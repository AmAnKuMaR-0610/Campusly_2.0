import { RequestHandler } from "express";
import { z } from "zod";
import { prisma } from "../config/db";
import { HttpError } from "../utils/httpError";

const ord = (n: number) => `${n}${["th", "st", "nd", "rd"][n % 10 > 3 || [11, 12, 13].includes(n % 100) ? 0 : n % 10]}`;

type Row = Awaited<ReturnType<typeof prisma.squad.findMany<{ include: { author: true } }>>>[number];
const dto = (s: Row) => ({
  id: s.id, eventName: s.eventName, category: s.category, title: s.title,
  author: s.author.name,
  branch: [s.author.branch, s.author.semester ? `${ord(s.author.semester)} Sem` : null].filter(Boolean).join(" "),
  skillsNeeded: s.skillsNeeded, slotsOpen: s.slotsOpen, contact: s.contact, authorId: s.authorId,
});

export const list: RequestHandler = async (req, res) => {
  const { category, page, limit } = z.object({
    category: z.enum(["all", "hackathon", "design", "robotics", "paper"]).default("all"),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().min(1).max(100).default(12),
  }).parse(req.query);
  const where = { slotsOpen: { gt: 0 }, ...(category !== "all" ? { category } : {}) };
  const [rows, total] = await Promise.all([
    prisma.squad.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      include: { author: true }, take: limit, skip: (page - 1) * limit }),
    prisma.squad.count({ where }),
  ]);
  res.json({ squads: rows.map(dto), total, page, totalPages: Math.max(1, Math.ceil(total / limit)) });
};

export const close: RequestHandler = async (req, res) => {
  const result = await prisma.squad.updateMany({
    where: { id: req.params.id as string, authorId: req.user!.id }, data: { slotsOpen: 0 },
  });
  if (!result.count) throw new HttpError(404, "Your request could not be found.");
  res.status(204).end();
};

export const create: RequestHandler = async (req, res) => {
  const b = z.object({
    eventName: z.string().trim().min(2),
    category: z.enum(["hackathon", "design", "robotics", "paper"]).default("hackathon"),
    title: z.string().trim().min(5).max(200),
    skillsNeeded: z.array(z.string().trim().min(1)).max(10).default([]),
    slotsOpen: z.number().int().min(1).max(10).default(1),
    contact: z.string().trim().min(2).max(100),
  }).parse(req.body);
  const s = await prisma.squad.create({ data: { ...b, authorId: req.user!.id }, include: { author: true } });
  res.status(201).json({ squad: dto(s) });
};

export const remove: RequestHandler = async (req, res) => {
  const s = await prisma.squad.findUnique({ where: { id: req.params.id as string } });
  if (!s) throw new HttpError(404, "Post not found");
  if (s.authorId !== req.user!.id && req.user!.role !== "PROCTOR") throw new HttpError(403, "Not your post");
  await prisma.squad.delete({ where: { id: s.id } });
  res.status(204).end();
};
