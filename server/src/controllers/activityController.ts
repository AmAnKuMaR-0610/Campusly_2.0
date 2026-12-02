import { RequestHandler } from "express";
import { z } from "zod";
import { prisma } from "../config/db";
import { HttpError } from "../utils/httpError";
import { toDateOnly } from "../utils/time";
import { REQUIRED_POINTS } from "../services/userService";
import { resolvePrivateCertificate, uploadPrivateCertificate } from "../services/storageService";

const dto = (a: {
  id: string;
  title: string;
  category: string;
  role: string;
  date: Date;
  points: number;
  status: string;
  proofUrl: string | null;
  proofMime: string | null;
  rejectionReason: string | null;
}) => ({
  id: a.id,
  title: a.title,
  category: a.category,
  role: a.role,
  date: toDateOnly(a.date),
  points: a.points,
  status: a.status,
  hasProof: Boolean(a.proofUrl),
  proofMime: a.proofMime,
  rejectionReason: a.rejectionReason,
});

/** Everything the Portfolio page shows */
export const portfolio: RequestHandler = async (req, res) => {
  const rows = await prisma.activity.findMany({
    where: { userId: req.user!.id },
    orderBy: { date: "desc" },
  });
  const verified = rows.filter((r) => r.status === "verified");
  const byCategory: Record<string, number> = {};
  for (const r of verified) byCategory[r.category] = (byCategory[r.category] ?? 0) + r.points;
  const totalPoints = verified.reduce((s, r) => s + r.points, 0);
  res.json({
    activities: rows.map(dto),
    totalPoints,
    pendingPoints: rows.filter((r) => r.status === "pending").reduce((s, r) => s + r.points, 0),
    requiredPoints: REQUIRED_POINTS,
    pointsToGo: Math.max(0, REQUIRED_POINTS - totalPoints),
    byCategory,
  });
};

/** Student self-submits an off-platform activity with optional proof file (PDF/image <= 5 MB) */
export const submit: RequestHandler = async (req, res) => {
  const b = z
    .object({
      title: z.string().trim().min(3).max(150),
      category: z.string().trim().min(1),
      role: z.string().trim().default("Participant"),
      date: z.string().min(8),
      points: z.coerce.number().int().min(1).max(50),
    })
    .parse(req.body);

  const parsedDate = new Date(b.date);
  if (isNaN(parsedDate.getTime())) throw new HttpError(400, "Invalid activity date");

  let proofUrl: string | null = null;
  let proofMime: string | null = null;
  if (req.file) {
    const uploaded = await uploadPrivateCertificate(req.user!.id, req.file);
    proofUrl = uploaded.storageKey;
    proofMime = uploaded.mime;
  }

  const a = await prisma.activity.create({
    data: {
      title: b.title,
      category: b.category,
      role: b.role,
      points: b.points,
      date: parsedDate,
      userId: req.user!.id,
      status: "pending",
      proofUrl,
      proofMime,
    },
  });
  res.status(201).json({ activity: dto(a) });
};

/** Private proof access: allowed ONLY for activity owner or PROCTOR */
export const getProof: RequestHandler = async (req, res) => {
  const act = await prisma.activity.findUnique({ where: { id: req.params.id as string } });
  if (!act || !act.proofUrl) throw new HttpError(404, "Proof document not found");
  if (act.userId !== req.user!.id && req.user!.role !== "PROCTOR") {
    throw new HttpError(403, "Only the owner or a proctor can view this proof");
  }

  const resolved = await resolvePrivateCertificate(act.proofUrl);
  if (req.query.raw === "1") {
    if (resolved.mode === "signedUrl") {
      return res.redirect(resolved.url);
    }
    res.setHeader("Content-Type", act.proofMime ?? "application/octet-stream");
    res.setHeader("Content-Disposition", `inline; filename="${resolved.filename}"`);
    return res.send(resolved.buffer);
  }

  if (resolved.mode === "signedUrl") {
    return res.json({ url: resolved.url, mime: act.proofMime });
  }
  return res.json({
    url: `/api/activities/${act.id}/proof?raw=1`,
    mime: act.proofMime,
    isApiStream: true,
  });
};

export const remove: RequestHandler = async (req, res) => {
  const exists = await prisma.activity.findUnique({ where: { id: req.params.id as string } });
  if (!exists) throw new HttpError(404, "Activity not found");
  if (exists.userId !== req.user!.id && req.user!.role !== "PROCTOR") {
    throw new HttpError(403, "Not your activity");
  }
  if (exists.status === "verified" && req.user!.role !== "PROCTOR") {
    throw new HttpError(400, "Cannot delete a verified activity");
  }
  await prisma.activity.delete({ where: { id: exists.id } });
  res.status(204).end();
};

export const setStatus: RequestHandler = async (req, res) => {
  const { status, reason } = z
    .object({
      status: z.enum(["verified", "pending", "rejected"]),
      reason: z.string().trim().max(400).optional(),
    })
    .parse(req.body);
  const exists = await prisma.activity.findUnique({ where: { id: req.params.id as string } });
  if (!exists) throw new HttpError(404, "Activity not found");
  const a = await prisma.activity.update({
    where: { id: exists.id },
    data: { status, rejectionReason: status === "rejected" ? reason ?? "Rejected by proctor" : null },
  });
  res.json({ activity: dto(a) });
};

export const pendingQueue: RequestHandler = async (_req, res) => {
  const rows = await prisma.activity.findMany({
    where: { status: "pending" },
    orderBy: { date: "asc" },
    include: { user: { select: { name: true, usn: true, email: true } } },
  });
  res.json({ activities: rows.map((r) => ({ ...dto(r), student: r.user })) });
};
