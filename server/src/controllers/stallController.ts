import { RequestHandler } from "express";
import { z } from "zod";
import { prisma } from "../config/db";
import { HttpError } from "../utils/httpError";
import { uploadPublicImage } from "../services/storageService";

const listQuery = z.object({
  q: z.string().trim().optional(),
  category: z.string().optional(),
  zone: z.string().optional(),
  eventId: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(40),
});

const stallDto = (s: {
  id: string;
  name: string;
  description: string;
  category: string;
  zone: string;
  exactSpot: string;
  priceRange: string;
  highlights: string[];
  timings: string;
  status: string;
  rejectionReason: string | null;
  imageUrl: string | null;
  clubId: string | null;
  ownerId: string;
  eventId: string | null;
  createdAt: Date;
  club?: { id: string; name: string; code: string } | null;
  owner?: { id: string; name: string; email: string } | null;
  event?: { id: string; title: string } | null;
}) => ({
  id: s.id,
  name: s.name,
  description: s.description,
  category: s.category,
  zone: s.zone,
  exactSpot: s.exactSpot,
  priceRange: s.priceRange,
  highlights: s.highlights,
  timings: s.timings,
  status: s.status,
  rejectionReason: s.rejectionReason,
  imageUrl: s.imageUrl,
  clubId: s.clubId,
  clubName: s.club?.name ?? null,
  ownerId: s.ownerId,
  ownerName: s.owner?.name ?? null,
  eventId: s.eventId,
  eventTitle: s.event?.title ?? null,
  createdAt: s.createdAt,
});

export const list: RequestHandler = async (req, res) => {
  const q = listQuery.parse(req.query);
  const where: any = { status: "APPROVED" };
  if (q.category && q.category !== "all") where.category = q.category;
  if (q.zone && q.zone !== "all") where.zone = q.zone;
  if (q.eventId && q.eventId !== "all") where.eventId = q.eventId;
  if (q.q) {
    where.OR = [
      { name: { contains: q.q, mode: "insensitive" } },
      { description: { contains: q.q, mode: "insensitive" } },
      { exactSpot: { contains: q.q, mode: "insensitive" } },
      { zone: { contains: q.q, mode: "insensitive" } },
    ];
  }

  const total = await prisma.stall.count({ where });
  const rows = await prisma.stall.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: q.limit,
    skip: (q.page - 1) * q.limit,
    include: {
      club: { select: { id: true, name: true, code: true } },
      owner: { select: { id: true, name: true, email: true } },
      event: { select: { id: true, title: true } },
    },
  });

  res.json({
    stalls: rows.map(stallDto),
    total,
    page: q.page,
    limit: q.limit,
    totalPages: Math.max(1, Math.ceil(total / q.limit)),
  });
};

export const mine: RequestHandler = async (req, res) => {
  const rows = await prisma.stall.findMany({
    where: { ownerId: req.user!.id },
    orderBy: { createdAt: "desc" },
    include: {
      club: { select: { id: true, name: true, code: true } },
      owner: { select: { id: true, name: true, email: true } },
      event: { select: { id: true, title: true } },
    },
  });
  res.json({ stalls: rows.map(stallDto) });
};

export const create: RequestHandler = async (req, res) => {
  const rawHighlights = req.body?.highlights;
  const parsedHighlights = Array.isArray(rawHighlights)
    ? rawHighlights
    : typeof rawHighlights === "string"
    ? rawHighlights
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const b = z
    .object({
      name: z.string().trim().min(2).max(120),
      description: z.string().trim().min(5).max(400),
      category: z.enum(["food", "posters", "accessories", "fragrance", "other"]).default("food"),
      zone: z.string().trim().min(2).max(100),
      exactSpot: z.string().trim().min(2).max(120),
      priceRange: z.string().trim().min(1).max(60),
      timings: z.string().trim().min(2).max(80).default("10:00 AM - 06:00 PM"),
      eventId: z.string().optional().transform((v) => (v && v.length > 0 ? v : undefined)),
      clubId: z.string().optional().transform((v) => (v && v.length > 0 ? v : undefined)),
    })
    .parse(req.body);

  if (b.eventId) {
    const ev = await prisma.event.findUnique({ where: { id: b.eventId }, select: { id: true } });
    if (!ev) throw new HttpError(400, "Unknown eventId");
  }

  let resolvedClubId = b.clubId ?? null;
  const dbUser = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: { coordinatorClubId: true },
  });
  if (!resolvedClubId && dbUser?.coordinatorClubId) {
    resolvedClubId = dbUser.coordinatorClubId;
  }

  let imageUrl: string | null = null;
  if (req.file) {
    const uploaded = await uploadPublicImage("stalls", req.file);
    imageUrl = uploaded.url;
  }

  const created = await prisma.stall.create({
    data: {
      name: b.name,
      description: b.description,
      category: b.category,
      zone: b.zone,
      exactSpot: b.exactSpot,
      priceRange: b.priceRange,
      timings: b.timings,
      highlights: parsedHighlights.slice(0, 8),
      imageUrl,
      clubId: resolvedClubId,
      ownerId: req.user!.id,
      eventId: b.eventId ?? null,
      status: "PENDING",
    },
    include: {
      club: { select: { id: true, name: true, code: true } },
      owner: { select: { id: true, name: true, email: true } },
      event: { select: { id: true, title: true } },
    },
  });

  res.status(201).json({ stall: stallDto(created) });
};

export const remove: RequestHandler = async (req, res) => {
  const stall = await prisma.stall.findUnique({ where: { id: req.params.id as string } });
  if (!stall) throw new HttpError(404, "Stall not found");
  if (stall.ownerId !== req.user!.id && req.user!.role !== "PROCTOR") {
    throw new HttpError(403, "You can only delete your own stall application");
  }
  await prisma.stall.delete({ where: { id: stall.id } });
  res.status(204).end();
};
