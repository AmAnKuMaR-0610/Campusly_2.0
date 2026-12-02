import { RequestHandler } from "express";
import { z } from "zod";
import { prisma } from "../config/db";
import { HttpError } from "../utils/httpError";
import { serializeEvent } from "../services/eventService";

const clubBody = z.object({
  name: z.string().trim().min(2).max(80),
  code: z.string().trim().toUpperCase().min(2).max(8),
  category: z.string().trim().min(1),
  summary: z.string().trim().min(1),
  about: z.string().trim().default(""),
  department: z.string().trim().min(1),
  recruitmentStatus: z.string().trim().default("open"),
  slotsAvailable: z.number().int().min(0).optional(),
  themeKey: z.string().trim().default("default"),
  accentColor: z.string().trim().default("#4F46E5"),
  bgStyle: z.string().trim().default("from-slate-900 via-indigo-950 to-slate-900"),
});

export const list: RequestHandler = async (_req, res) => {
  const clubs = await prisma.club.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: {
        select: { events: { where: { status: "APPROVED" } } },
      },
    },
  });
  res.json({ clubs });
};

export const get: RequestHandler = async (req, res) => {
  const club = await prisma.club.findUnique({
    where: { id: req.params.id as string },
    include: {
      _count: { select: { events: { where: { status: "APPROVED" } } } },
      events: {
        where: { status: "APPROVED" },
        orderBy: { startTime: "asc" },
        include: { club: true, _count: { select: { registrations: true } } },
      },
    },
  });
  if (!club) throw new HttpError(404, "Club not found");
  const emptyCtx = { registered: new Set<string>(), bookmarked: new Set<string>() };
  const { events, ...clubRest } = club;
  res.json({
    club: clubRest,
    events: events.map((e) => serializeEvent(e, emptyCtx)),
  });
};

export const create: RequestHandler = async (req, res) =>
  res.status(201).json({ club: await prisma.club.create({ data: clubBody.parse(req.body) }) });

export const update: RequestHandler = async (req, res) => {
  const exists = await prisma.club.findUnique({ where: { id: req.params.id as string } });
  if (!exists) throw new HttpError(404, "Club not found");
  res.json({ club: await prisma.club.update({ where: { id: exists.id }, data: clubBody.partial().parse(req.body) }) });
};
