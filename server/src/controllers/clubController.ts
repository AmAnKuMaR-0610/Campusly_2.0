import { RequestHandler } from "express";
import { z } from "zod";
import { prisma } from "../config/db";
import { HttpError } from "../utils/httpError";
import { serializeEvent } from "../services/eventService";

const clubBody = z.object({
  name: z.string().trim().min(2, "Club name must be at least 2 characters").max(80),
  code: z.string().trim().toUpperCase().min(2, "Code must be 2–8 characters").max(8),
  category: z.string().trim().min(1),
  summary: z.string().trim().min(5, "Description must be at least 5 characters").max(400),
  about: z.string().trim().max(1200).default(""),
  department: z.string().trim().min(1).default("Campus-wide"),
  isRecruiting: z.boolean().default(true),
  slotsAvailable: z.number().int().min(0).nullable().optional(),
  established: z.number().int().min(1900).max(2050).nullable().optional(),
  memberCount: z.number().int().min(1).max(5000).default(25),
  themeKey: z.string().trim().default("default"),
  accentColor: z.string().trim().default("#4F46E5"),
  bgStyle: z.string().trim().default("from-slate-900 via-indigo-950 to-slate-900"),
  flagshipFests: z.array(z.string().trim().min(1)).max(8).optional(),
  coordinatorUserId: z.string().trim().optional().nullable(),
});

export const list: RequestHandler = async (req, res) => {
  const q = typeof req.query.search === "string" ? req.query.search.trim() : typeof req.query.q === "string" ? req.query.q.trim() : "";
  const category = typeof req.query.category === "string" ? req.query.category.trim().toLowerCase() : "all";
  const auditionsOpen = req.query.auditionsOpen === "true";

  const rows = await prisma.club.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: {
        select: { events: { where: { status: "APPROVED", completed: false, endTime: { gt: new Date() } } } },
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
      _count: { select: { events: { where: { status: "APPROVED", completed: false, endTime: { gt: new Date() } } } } },
      events: {
        where: { status: "APPROVED", completed: false, endTime: { gt: new Date() } },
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

export const create: RequestHandler = async (req, res) => {
  const { coordinatorUserId, ...clubData } = clubBody.parse(req.body);

  if (coordinatorUserId) {
    const target = await prisma.user.findUnique({ where: { id: coordinatorUserId } });
    if (!target) throw new HttpError(404, "Selected coordinator student not found");
    if (target.role === "PROCTOR") throw new HttpError(400, "Cannot assign a proctor as club coordinator");
  }

  try {
    const created = await prisma.$transaction(async (tx) => {
      const c = await tx.club.create({
        data: {
          ...clubData,
        },
        include: {
          _count: { select: { events: { where: { status: "APPROVED", completed: false, endTime: { gt: new Date() } } } } },
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: req.user!.id,
          action: "CLUB_CREATED",
          targetType: "CLUB",
          targetId: c.id,
          reason: `Created club ${c.name} (${c.code})`,
          metadata: { name: c.name, code: c.code, category: c.category },
        },
      });

      if (coordinatorUserId) {
        await tx.user.update({
          where: { id: coordinatorUserId },
          data: { role: "COORDINATOR", coordinatorClubId: c.id },
        });
        await tx.auditLog.create({
          data: {
            actorId: req.user!.id,
            action: "COORDINATOR_ASSIGNED",
            targetType: "USER",
            targetId: coordinatorUserId,
            reason: `Assigned during creation of ${c.name}`,
            metadata: { clubId: c.id, clubName: c.name },
          },
        });
      }

      return c;
    });

    res.status(201).json({ club: created });
  } catch (e) {
    if (e instanceof Error && "code" in e && e.code === "P2002") throw new HttpError(409, "A club with that name or code already exists");
    throw e;
  }
};

export const update: RequestHandler = async (req, res) => {
  const exists = await prisma.club.findUnique({ where: { id: req.params.id as string } });
  if (!exists) throw new HttpError(404, "Club not found");

  const { coordinatorUserId, ...clubData } = clubBody.partial().parse(req.body);

  if (clubData.isRecruiting !== undefined && clubData.isRecruiting !== exists.isRecruiting) {
    throw new HttpError(403, "Only the coordinator of this club can change recruitment status");
  }

  if (coordinatorUserId) {
    const target = await prisma.user.findUnique({ where: { id: coordinatorUserId } });
    if (!target) throw new HttpError(404, "Selected coordinator student not found");
    if (target.role === "PROCTOR") throw new HttpError(400, "Cannot assign a proctor as club coordinator");
  }

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const c = await tx.club.update({
        where: { id: exists.id },
        data: {
          ...clubData,
        },
        include: {
          _count: { select: { events: { where: { status: "APPROVED", completed: false, endTime: { gt: new Date() } } } } },
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: req.user!.id,
          action: "CLUB_UPDATED",
          targetType: "CLUB",
          targetId: c.id,
          reason: `Updated details for ${c.name}`,
          metadata: { name: c.name, code: c.code },
        },
      });

      if (coordinatorUserId) {
        await tx.user.update({
          where: { id: coordinatorUserId },
          data: { role: "COORDINATOR", coordinatorClubId: c.id },
        });
        await tx.auditLog.create({
          data: {
            actorId: req.user!.id,
            action: "COORDINATOR_ASSIGNED",
            targetType: "USER",
            targetId: coordinatorUserId,
            reason: `Assigned while updating ${c.name}`,
            metadata: { clubId: c.id, clubName: c.name },
          },
        });
      }

      return c;
    });

    res.json({ club: updated });
  } catch (e) {
    if (e instanceof Error && "code" in e && e.code === "P2002") throw new HttpError(409, "A club with that name or code already exists");
    throw e;
  }
};

export const setRecruitment: RequestHandler = async (req, res) => {
  const { isRecruiting } = z.object({ isRecruiting: z.boolean() }).parse(req.body);
  if (req.user!.role !== "COORDINATOR") {
    throw new HttpError(403, "Only the coordinator of this club can change recruitment status");
  }

  const club = await prisma.club.findUnique({ where: { id: req.params.id as string } });
  if (!club) throw new HttpError(404, "Club not found");

  const dbUser = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: { coordinatorClubId: true },
  });
  if (!dbUser?.coordinatorClubId || dbUser.coordinatorClubId !== club.id) {
    throw new HttpError(403, "Coordinators can only toggle recruitment status for their own club");
  }

  const updated = await prisma.club.update({
    where: { id: club.id },
    data: {
      isRecruiting,
    },
    include: {
      _count: { select: { events: { where: { status: "APPROVED", completed: false, endTime: { gt: new Date() } } } } },
    },
  });

  res.json({ club: updated });
};
