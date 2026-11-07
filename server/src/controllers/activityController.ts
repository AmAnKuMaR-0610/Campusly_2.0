import { RequestHandler } from "express";
import { z } from "zod";
import { prisma } from "../config/db";
import { HttpError } from "../utils/httpError";
import { toDateOnly } from "../utils/time";
import { REQUIRED_POINTS } from "../services/userService";

const dto = (a: { id: string; title: string; category: string; role: string; date: Date; points: number; status: string }) => ({
  id: a.id, title: a.title, category: a.category, role: a.role, date: toDateOnly(a.date), points: a.points, status: a.status,
});

/** Everything the Portfolio page shows */
export const portfolio: RequestHandler = async (req, res) => {
  const rows = await prisma.activity.findMany({ where: { userId: req.user!.id }, orderBy: { date: "desc" } });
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

/** Student self-submits an off-platform activity (e.g. certificate); stays "pending" until an admin verifies */
export const submit: RequestHandler = async (req, res) => {
  const b = z.object({
    title: z.string().trim().min(3).max(150),
    category: z.string().trim().min(1),
    role: z.string().trim().default("Participant"),
    date: z.string().min(8),
    points: z.number().int().min(1).max(50),
  }).parse(req.body);
  const a = await prisma.activity.create({
    data: { ...b, date: new Date(b.date), userId: req.user!.id, status: "pending" },
  });
  res.status(201).json({ activity: dto(a) });
};

export const setStatus: RequestHandler = async (req, res) => {
  const { status } = z.object({ status: z.enum(["verified", "pending", "rejected"]) }).parse(req.body);
  const exists = await prisma.activity.findUnique({ where: { id: req.params.id as string } });
  if (!exists) throw new HttpError(404, "Activity not found");
  const a = await prisma.activity.update({ where: { id: exists.id }, data: { status } });
  res.json({ activity: dto(a) });
};

export const pendingQueue: RequestHandler = async (_req, res) => {
  const rows = await prisma.activity.findMany({
    where: { status: "pending" }, orderBy: { date: "asc" },
    include: { user: { select: { name: true, usn: true, email: true } } },
  });
  res.json({ activities: rows.map((r) => ({ ...dto(r), student: r.user })) });
};
