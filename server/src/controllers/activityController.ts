import { removeStoredFile } from "../services/storageService";
import { RequestHandler } from "express";
import { z } from "zod";
import { prisma } from "../config/db";
import { HttpError } from "../utils/httpError";
import { toDateOnly } from "../utils/time";
import { REQUIRED_POINTS } from "../services/userService";
import { resolvePrivateCertificate, uploadPrivateCertificate } from "../services/storageService";

const SAMPLE_THEMES: Record<string, { bg1: string; bg2: string; badge: string; label: string }> = {
  "sample://technical": { bg1: "#1E1B4B", bg2: "#4F46E5", badge: "Technical", label: "CERTIFICATE OF ACHIEVEMENT" },
  "sample://social": { bg1: "#064E3B", bg2: "#059669", badge: "Social Outreach", label: "COMMUNITY SERVICE CITATION" },
  "sample://cultural": { bg1: "#7C2D12", bg2: "#EA580C", badge: "Cultural", label: "CULTURAL MERIT DIPLOMA" },
  "sample://hardware": { bg1: "#1E293B", bg2: "#0284C7", badge: "Hardware", label: "ENGINEERING DESIGN MERIT" },
};

function renderSampleCertSvg(key: string, title: string, category: string, points: number, dateStr: string, status: string) {
  const t = SAMPLE_THEMES[key] ?? SAMPLE_THEMES["sample://technical"];
  const safeTitle = title.replace(/[<>&"]/g, "");
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${t.bg1}"/>
      <stop offset="100%" stop-color="${t.bg2}"/>
    </linearGradient>
  </defs>
  <rect width="800" height="520" rx="24" fill="url(#bg)"/>
  <rect x="24" y="24" width="752" height="472" rx="18" fill="#FFFCF8" fill-opacity="0.96"/>
  <rect x="44" y="44" width="712" height="432" rx="12" fill="none" stroke="${t.bg2}" stroke-opacity="0.25" stroke-width="2"/>
  <text x="400" y="106" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="700" letter-spacing="4" fill="${t.bg2}">${t.label}</text>
  <text x="400" y="155" text-anchor="middle" font-family="sans-serif" font-size="16" fill="#77717A">BMS College of Engineering, Bengaluru</text>
  <text x="400" y="232" text-anchor="middle" font-family="sans-serif" font-size="28" font-weight="800" fill="#29252A">${safeTitle}</text>
  <text x="400" y="274" text-anchor="middle" font-family="sans-serif" font-size="16" fill="#57534E">${status === "verified" ? "Awarded" : "Requested"} +${points} AICTE Activity Points • ${category}</text>
  <line x1="200" y1="336" x2="600" y2="336" stroke="#EAE0D7" stroke-width="2"/>
  <text x="240" y="388" text-anchor="middle" font-family="monospace" font-size="14" fill="#77717A">DATE: ${dateStr}</text>
  <text x="560" y="388" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="700" fill="#29976B">SAMPLE • ${status.toUpperCase()}</text>
</svg>`;
}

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
  submittedAt: Date | null;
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
  submittedAt: a.submittedAt?.toISOString() ?? null,
  certificateId: a.proofUrl?.startsWith("issued:") ? a.id : null,
  proofMime: a.proofMime,
  fileUrl: a.proofUrl ? `/api/activities/${a.id}/proof?raw=1` : null,
  rejectionReason: a.rejectionReason,
});

/** Return metadata only. The individual proof endpoint enforces access again. */
export const studentDocuments: RequestHandler = async (req, res) => {
  const student = await prisma.user.findFirst({
    where: { id: req.params.userId as string, role: { in: ["STUDENT", "COORDINATOR"] } },
    select: {
      activities: {
        where: { proofUrl: { not: null } },
        orderBy: [{ submittedAt: { sort: "desc", nulls: "last" } }, { date: "desc" }, { id: "asc" }],
      },
    },
  });
  if (!student) throw new HttpError(404, "Student not found");
  res.setHeader("Cache-Control", "private, no-store");
  res.json({ documents: student.activities.map(dto) });
};

/** Everything the Portfolio page shows */
export const portfolio: RequestHandler = async (req, res) => {
  const [user, rows] = await Promise.all([
    prisma.user.findUnique({ where: { id: req.user!.id }, select: { targetPoints: true, semester: true } }),
    prisma.activity.findMany({
      where: { userId: req.user!.id },
      orderBy: { date: "desc" },
    }),
  ]);
  const target = user?.targetPoints ?? REQUIRED_POINTS;
  const verified = rows.filter((r) => r.status === "verified");
  const pending = rows.filter((r) => r.status === "pending");
  const byCategory: Record<string, number> = {};
  for (const r of verified) byCategory[r.category] = (byCategory[r.category] ?? 0) + r.points;
  const totalPoints = verified.reduce((s, r) => s + r.points, 0);
  const pendingPoints = pending.reduce((s, r) => s + r.points, 0);
  const certificates = rows.filter((r) => Boolean(r.proofUrl)).map(dto);

  res.json({
    activities: rows.map(dto),
    totalPoints,
    verifiedPoints: totalPoints,
    pendingPoints,
    requiredPoints: target,
    pointsToGo: Math.max(0, target - totalPoints),
    byCategory,
    verifiedCount: verified.length,
    pendingCount: pending.length,
    certificatesCount: certificates.length,
    certificates,
    domainHealth: Object.keys(byCategory).length >= 2 ? "healthy" : "needs_balance",
    semesterPace: user?.semester ? `${(totalPoints / user.semester).toFixed(1)} verified pts / semester` : "Add your semester to see your pace",
  });
};

/** Student self-submits an off-platform activity with optional proof file (PDF/JPG/PNG <= 2 MB) */
export const submit: RequestHandler = async (req, res) => {
  const rawBody = {
    title: req.body?.title || req.body?.eventName,
    category: req.body?.category || req.body?.domain,
    role: req.body?.role || "Participant",
    date: req.body?.date,
    points: req.body?.points ?? 10,
  };
  const b = z
    .object({
      title: z.string().trim().min(3).max(150),
      category: z.string().trim().min(1),
      role: z.string().trim().default("Participant"),
      date: z.string().min(8),
      points: z.coerce.number().int().min(1).max(50),
    })
    .parse(rawBody);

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

  res.setHeader("Cache-Control", "private, no-store");
  if (act.proofUrl === "issued:" + act.id) {
    if (req.query.raw !== "1") {
      return res.json({ url: `/api/activities/${act.id}/proof?raw=1`, mime: "application/pdf", isApiStream: true });
    }
    const file = await prisma.issuedCertificate.findUnique({ where: { activityId: act.id } });
    if (!file) throw new HttpError(404, "Certificate unavailable");
    res.type("application/pdf");
    res.setHeader("Content-Disposition", `inline; filename="Campusly-${act.id}.pdf"`);
    return res.send(Buffer.from(file.pdf));
  }

  if (act.proofUrl.startsWith("sample://")) {
    const svg = renderSampleCertSvg(act.proofUrl, act.title, act.category, act.points, toDateOnly(act.date), act.status);
    if (req.query.raw === "1") {
      res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
      res.setHeader("Content-Disposition", `inline; filename="${act.id}.svg"`);
      return res.send(svg);
    }
    return res.json({
      url: `/api/activities/${act.id}/proof?raw=1`,
      mime: "image/svg+xml",
      isApiStream: true,
    });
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
  await removeStoredFile(exists.proofUrl, "certificates");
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
