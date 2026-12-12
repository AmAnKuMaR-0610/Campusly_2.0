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
  isRecruiting: z.boolean().default(true),
  slotsAvailable: z.number().int().min(0).optional(),
  themeKey: z.string().trim().default("default"),
  accentColor: z.string().trim().default("#4F46E5"),
  bgStyle: z.string().trim().default("from-slate-900 via-indigo-950 to-slate-900"),
});

export const list: RequestHandler = async (req, res) => {
  const q = typeof req.query.search === "string" ? req.query.search.trim() : typeof req.query.q === "string" ? req.query.q.trim() : "";
  const category = typeof req.query.category === "string" ? req.query.category.trim().toLowerCase() : "all";
  const auditionsOpen = req.query.auditionsOpen === "true";

  const rows = await prisma.club.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: {
        select: { events: { where: { status: "APPROVED" } } },
      },
    },
  });

  const filtered = rows.filter((c) => {
    if (auditionsOpen && !c.isRecruiting) {
      return false;
    }
    if (category && category !== "all") {
      const catText = `${c.category} ${c.name} ${c.summary}`.toLowerCase();
      if (category === "technical" && !c.category.toLowerCase().includes("technical")) return false;
      else if (category === "arts" && !c.category.toLowerCase().includes("cultural") && !c.category.toLowerCase().includes("art")) return false;
      else if (category === "media" && !c.category.toLowerCase().includes("media")) return false;
      else if (category === "theatre" && !c.category.toLowerCase().includes("theatre")) return false;
      else if (category === "hardware" && !c.category.toLowerCase().includes("hardware")) return false;
      else if (category === "social" && !c.category.toLowerCase().includes("social")) return false;
      else if (!["technical", "arts", "media", "theatre", "hardware", "social"].includes(category) && !catText.includes(category)) return false;
    }
    if (q) {
      const hay = `${c.name} ${c.code} ${c.department} ${c.category} ${c.summary} ${c.flagshipFests.join(" ")}`.toLowerCase();
      if (!hay.includes(q.toLowerCase())) return false;
    }
    return true;
  });

  res.json({ clubs: filtered, total: rows.length });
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

export const setRecruitment: RequestHandler = async (req, res) => {
  const { isRecruiting } = z.object({ isRecruiting: z.boolean() }).parse(req.body);
  const club = await prisma.club.findUnique({ where: { id: req.params.id as string } });
  if (!club) throw new HttpError(404, "Club not found");

  if (req.user!.role !== "PROCTOR") {
    const dbUser = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: { coordinatorClubId: true },
    });
    if (!dbUser?.coordinatorClubId || dbUser.coordinatorClubId !== club.id) {
      throw new HttpError(403, "Coordinators can only toggle recruitment status for their own club");
    }
  }

  const updated = await prisma.club.update({
    where: { id: club.id },
    data: {
      isRecruiting,
      recruitmentStatus: isRecruiting ? "open" : "closed",
    },
    include: {
      _count: { select: { events: { where: { status: "APPROVED" } } } },
    },
  });

  res.json({ club: updated });
};
