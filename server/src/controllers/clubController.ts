import { RequestHandler } from "express";
import { z } from "zod";
import { prisma } from "../config/db";
import { HttpError } from "../utils/httpError";

const clubBody = z.object({
  name: z.string().trim().min(2).max(80),
  code: z.string().trim().toUpperCase().min(2).max(8),
  category: z.string().trim().min(1),
  summary: z.string().trim().min(1),
  department: z.string().trim().min(1),
  recruitmentStatus: z.string().trim().default("open"),
  slotsAvailable: z.number().int().min(0).optional(),
});

export const list: RequestHandler = async (_req, res) =>
  res.json({ clubs: await prisma.club.findMany({ orderBy: { name: "asc" } }) });

export const get: RequestHandler = async (req, res) => {
  const club = await prisma.club.findUnique({ where: { id: req.params.id as string } });
  if (!club) throw new HttpError(404, "Club not found");
  res.json({ club });
};

export const create: RequestHandler = async (req, res) =>
  res.status(201).json({ club: await prisma.club.create({ data: clubBody.parse(req.body) }) });

export const update: RequestHandler = async (req, res) =>
  res.json({ club: await prisma.club.update({ where: { id: req.params.id as string }, data: clubBody.partial().parse(req.body) }) });
