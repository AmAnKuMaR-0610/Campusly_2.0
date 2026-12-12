import type { Prisma } from "../generated/prisma/client";
import { RequestHandler } from "express";
import { z } from "zod";
import { prisma } from "../config/db";
import { HttpError } from "../utils/httpError";
import { removeStoredFile, uploadPublicImage } from "../services/storageService";

const listQuery = z.object({
  q: z.string().trim().optional(),
  search: z.string().trim().optional(),
  category: z.string().optional(),
  zone: z.string().optional(),
  eventId: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(60),
});

const stallDto = (s: {
  id: string;
  stallNumber: string;
  festTitle: string;
  festDateRange: string;
  name: string;
  description: string;
  category: string;
  zone: string;
  exactSpot: string;
  priceRange: string;
  highlights: string[];
  timings: string;
  queueStatus: string;
  waitTimeMinutes: number;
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
  stallNumber: s.stallNumber,
  festTitle: s.festTitle,
  festDateRange: s.festDateRange,
  name: s.name,
  description: s.description,
  category: s.category,
  zone: s.zone,
  exactSpot: s.exactSpot,
  priceRange: s.priceRange,
  highlights: s.highlights,
  timings: s.timings,
  queueStatus: s.queueStatus,
  waitTimeMinutes: s.waitTimeMinutes,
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
  const searchTerm = (q.search || q.q || "").toLowerCase();
  const baseWhere: Prisma.StallWhereInput = { status: "APPROVED" };
  if (q.eventId && q.eventId !== "all") baseWhere.eventId = q.eventId;

  const allApproved = await prisma.stall.findMany({
    where: baseWhere,
    orderBy: [{ stallNumber: "asc" }, { createdAt: "desc" }],
    include: {
      club: { select: { id: true, name: true, code: true } },
      owner: { select: { id: true, name: true, email: true } },
      event: { select: { id: true, title: true } },
    },
  });

  const zoneCounts: Record<string, number> = {};
  for (const s of allApproved) {
    zoneCounts[s.zone] = (zoneCounts[s.zone] ?? 0) + 1;
  }

  const filtered = allApproved.filter((s) => {
    if (q.category && q.category !== "all" && s.category !== q.category) return false;
    if (q.zone && q.zone !== "all" && s.zone !== q.zone) return false;
    if (searchTerm) {
      const hay = `${s.name} ${s.description} ${s.zone} ${s.exactSpot} ${s.highlights.join(" ")}`.toLowerCase();
      if (!hay.includes(searchTerm)) return false;
    }
    return true;
  });

  const total = filtered.length;
  const start = (q.page - 1) * q.limit;
  const paged = filtered.slice(start, start + q.limit);
  const fest = allApproved[0]
    ? { title: allApproved[0].festTitle, dateRange: allApproved[0].festDateRange }
    : { title: "Fest Stalls", dateRange: "" };

  res.json({
    fest,
    stalls: paged.map(stallDto),
    total,
    allTotal: allApproved.length,
    zoneCounts,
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

  const event = b.eventId
    ? await prisma.event.findUnique({ where: { id: b.eventId }, select: { id: true, title: true } })
    : null;
  if (b.eventId && !event) throw new HttpError(400, "Unknown eventId");

  const owner = await prisma.user.findUniqueOrThrow({
    where: { id: req.user!.id },
    select: { id: true, name: true, email: true, coordinatorClubId: true },
  });
  const clubId = b.clubId ?? owner.coordinatorClubId;
  const club = clubId
    ? await prisma.club.findUnique({ where: { id: clubId }, select: { id: true, name: true, code: true } })
    : null;
  if (clubId && !club) throw new HttpError(400, "Unknown clubId");

  const fest = await prisma.stall.findFirst({
    where: { status: "APPROVED" }, orderBy: { stallNumber: "asc" },
    select: { festTitle: true, festDateRange: true },
  });

  let imageUrl: string | null = null;
  if (req.file) {
    const uploaded = await uploadPublicImage("stalls", req.file);
    imageUrl = uploaded.url;
  }

  const created = await prisma.stall.create({
    data: {
      festTitle: fest?.festTitle ?? "Fest Stalls",
      festDateRange: fest?.festDateRange ?? "",
      name: b.name,
      description: b.description,
      category: b.category,
      zone: b.zone,
      exactSpot: b.exactSpot,
      priceRange: b.priceRange,
      timings: b.timings,
      highlights: parsedHighlights.slice(0, 8),
      imageUrl,
      clubId,
      ownerId: req.user!.id,
      eventId: b.eventId ?? null,
      status: "PENDING",
    },
  }).catch(async (error) => {
    await removeStoredFile(imageUrl, "stalls");
    throw error;
  });

  res.status(201).json({ stall: stallDto({
    ...created, event, club, owner: { id: owner.id, name: owner.name, email: owner.email },
  }) });
};

export const remove: RequestHandler = async (req, res) => {
  const stall = await prisma.stall.findUnique({ where: { id: req.params.id as string } });
  if (!stall) throw new HttpError(404, "Stall not found");
  if (stall.ownerId !== req.user!.id && req.user!.role !== "PROCTOR") {
    throw new HttpError(403, "You can only delete your own stall application");
  }
  await prisma.stall.delete({ where: { id: stall.id } });
  await removeStoredFile(stall.imageUrl, "stalls");
  res.status(204).end();
};

export const get: RequestHandler = async (req, res) => {
  const stall = await prisma.stall.findFirst({
    where: { id: req.params.id as string, status: "APPROVED" },
    include: { club: true, event: true },
  });
  if (!stall) throw new HttpError(404, "Stall unavailable");
  res.json({ stall: stallDto(stall) });
};
