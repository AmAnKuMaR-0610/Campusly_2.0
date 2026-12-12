import { RequestHandler } from "express";
import { prisma } from "../config/db";

export const unifiedSearch: RequestHandler = async (req, res) => {
  const raw = typeof req.query.q === "string" ? req.query.q.trim() : "";
  if (!raw) {
    res.json({ events: [], clubs: [], stalls: [] });
    return;
  }

  const [events, clubs, stalls] = await Promise.all([
    prisma.event.findMany({
      where: {
        status: "APPROVED", completed: false, endTime: { gt: new Date() },
        OR: [
          { title: { contains: raw, mode: "insensitive" } },
          { shortDesc: { contains: raw, mode: "insensitive" } },
          { venue: { contains: raw, mode: "insensitive" } },
          { club: { name: { contains: raw, mode: "insensitive" } } },
        ],
      },
      orderBy: { startTime: "asc" },
      take: 6,
      select: {
        id: true,
        title: true,
        venue: true,
        category: true,
        points: true,
        approvedPoints: true,
        club: { select: { name: true } },
      },
    }),
    prisma.club.findMany({
      where: {
        OR: [
          { name: { contains: raw, mode: "insensitive" } },
          { code: { contains: raw, mode: "insensitive" } },
          { department: { contains: raw, mode: "insensitive" } },
          { category: { contains: raw, mode: "insensitive" } },
        ],
      },
      orderBy: { name: "asc" },
      take: 6,
      select: {
        id: true,
        name: true,
        code: true,
        department: true,
        category: true,
        isRecruiting: true,
      },
    }),
    prisma.stall.findMany({
      where: {
        status: "APPROVED",
        OR: [
          { name: { contains: raw, mode: "insensitive" } },
          { description: { contains: raw, mode: "insensitive" } },
          { zone: { contains: raw, mode: "insensitive" } },
          { exactSpot: { contains: raw, mode: "insensitive" } },
        ],
      },
      orderBy: { stallNumber: "asc" },
      take: 6,
      select: {
        id: true,
        stallNumber: true,
        name: true,
        category: true,
        zone: true,
        priceRange: true,
      },
    }),
  ]);

  res.json({
    events: events.map((e) => ({
      id: e.id,
      title: e.title,
      venue: e.venue,
      category: e.category,
      club: e.club.name,
      points: e.approvedPoints ?? e.points,
    })),
    clubs,
    stalls,
  });
};
