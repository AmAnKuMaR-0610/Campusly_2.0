import { randomUUID } from "node:crypto";
import { createCertificate } from "./certificateService";
import type { Prisma } from "../generated/prisma/client";
import { removeStoredFile } from "./storageService";
import { z } from "zod";
import { prisma } from "../config/db";
import { HttpError } from "../utils/httpError";
import { parseIst, toDateOnly, toDisplayDate, toLocalIso, toTimeRange } from "../utils/time";

type EventRow = Awaited<ReturnType<typeof loadRows>>[number];

const loadRows = (where: Prisma.EventWhereInput, take?: number, skip?: number) =>
  prisma.event.findMany({
    where,
    orderBy: { startTime: "asc" },
    ...(take !== undefined ? { take } : {}),
    ...(skip !== undefined ? { skip } : {}),
    include: { club: true, _count: { select: { registrations: true } } },
  });

export function serializeEvent(
  e: EventRow,
  ctx: {
    registered: Set<string>;
    bookmarked: Set<string>;
    userPoints?: number;
    registeredEvents?: Array<{ id: string; title: string; startTime: Date; endTime: Date }>;
  }
) {
  const seatsLeft = Math.max(0, e.totalSeats - e._count.registrations);
  const effectivePoints = e.approvedPoints ?? e.points;
  const userPoints = ctx.userPoints ?? 0;

  let clashWith: { id: string; title: string; overlapMinutes: number } | null = null;
  if (ctx.registeredEvents && ctx.registeredEvents.length > 0) {
    const isSelfRegistered = ctx.registered.has(e.id);
    const overlapping = ctx.registeredEvents.find(
      (other) =>
        other.id !== e.id &&
        other.startTime < e.endTime &&
        other.endTime > e.startTime &&
        (!isSelfRegistered ||
          other.startTime.getTime() < e.startTime.getTime() ||
          (other.startTime.getTime() === e.startTime.getTime() && other.id < e.id))
    );
    if (overlapping) {
      clashWith = {
        id: overlapping.id,
        title: overlapping.title,
        overlapMinutes: Math.round(
          (Math.min(overlapping.endTime.getTime(), e.endTime.getTime()) -
            Math.max(overlapping.startTime.getTime(), e.startTime.getTime())) /
            60000
        ),
      };
    }
  }

  return {
    id: e.id,
    title: e.title,
    club: e.club.name,
    clubCode: e.club.code,
    department: e.department || e.club.department,
    clubId: e.clubId,
    organizerId: e.organizerId,
    category: e.category,
    status: e.status,
    isLiveNow: !e.completed && e.startTime <= new Date() && new Date() < e.endTime,
    proposedPoints: e.proposedPoints,
    approvedPoints: e.approvedPoints,
    rejectionReason: e.rejectionReason,
    date: toDateOnly(e.startTime),
    displayDate: toDisplayDate(e.startTime),
    time: toTimeRange(e.startTime, e.endTime),
    startTimeIso: toLocalIso(e.startTime),
    endTimeIso: toLocalIso(e.endTime),
    venue: e.venue,
    points: effectivePoints,
    projectedPoints: userPoints + effectivePoints,
    clashWith,
    seatsLeft,
    totalSeats: e.totalSeats,
    registeredCount: e._count.registrations,
    isRegistered: ctx.registered.has(e.id),
    isBookmarked: ctx.bookmarked.has(e.id),
    registrationStatus: seatsLeft === 0 ? "sold_out" : seatsLeft <= 10 ? "closing_soon" : "open",
    shortDesc: e.shortDesc,
    fullDesc: e.fullDesc,
    eligibility: e.eligibility,
    entryFee: e.entryFee,
    posterBg: e.posterBg,
    posterUrl: e.posterUrl,
    coordinators: e.coordinators,
    prerequisites: e.prerequisites,
    completed: e.completed,
    clubTheme: {
      themeKey: e.club.themeKey,
      accentColor: e.club.accentColor,
      bgStyle: e.club.bgStyle,
    },
  };
}

async function userContext(userId: string | undefined, eventIds: string[]) {
  if (!userId) {
    return {
      registered: new Set<string>(),
      bookmarked: new Set<string>(),
      userPoints: 0,
      registeredEvents: [],
    };
  }
  const [regs, marks, ptsAgg] = await Promise.all([
    prisma.registration.findMany({
      where: { userId },
      select: {
        eventId: true,
        event: { select: { id: true, title: true, startTime: true, endTime: true } },
      },
    }),
    eventIds.length > 0
      ? prisma.bookmark.findMany({ where: { userId, eventId: { in: eventIds } }, select: { eventId: true } })
      : Promise.resolve([]),
    prisma.activity.aggregate({
      where: { userId, status: "verified" },
      _sum: { points: true },
    }),
  ]);
  return {
    registered: new Set(regs.map((r) => r.eventId)),
    bookmarked: new Set(marks.map((m) => m.eventId)),
    userPoints: ptsAgg._sum.points ?? 0,
    registeredEvents: regs.map((r) => r.event),
  };
}

/* ---------- queries ---------- */

export const listQuery = z.object({
  category: z.enum(["all", "technical", "cultural", "hardware", "sports", "volunteering", "recruitment"]).optional(),
  q: z.string().trim().optional(),
  search: z.string().trim().optional(),
  hasSeats: z.enum(["true", "false"]).optional(),
  highPoints: z.enum(["true", "false"]).optional(),
  saved: z.enum(["true", "false"]).optional(),
  clubId: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export async function listEvents(query: z.infer<typeof listQuery>, userId?: string) {
  const where: Prisma.EventWhereInput = { status: "APPROVED", completed: false, endTime: { gt: new Date() } };
  const searchTerm = query.search || query.q;
  if (query.category && query.category !== "all") where.category = query.category;
  if (query.clubId) where.clubId = query.clubId;
  if (query.highPoints === "true") {
    where.AND = [{ OR: [{ approvedPoints: { gte: 12 } }, { approvedPoints: null, points: { gte: 12 } }] }];
  }
  if (query.from || query.to) {
    where.startTime = {
      ...(query.from ? { gte: parseIst(query.from) } : {}),
      ...(query.to ? { lte: parseIst(query.to) } : {}),
    };
  }
  if (searchTerm) {
    where.OR = [
      { title: { contains: searchTerm, mode: "insensitive" } },
      { shortDesc: { contains: searchTerm, mode: "insensitive" } },
      { venue: { contains: searchTerm, mode: "insensitive" } },
      { club: { name: { contains: searchTerm, mode: "insensitive" } } },
    ];
  }
  if (query.saved === "true") {
    if (!userId) throw new HttpError(401, "Log in to see saved events");
    where.bookmarks = { some: { userId } };
  }

  if (query.hasSeats === "true") {
    const available = await prisma.$queryRaw<Array<{ id: string }>>`
      SELECT e.id FROM "Event" e LEFT JOIN "Registration" r ON r."eventId" = e.id
      WHERE e.status = 'APPROVED' AND NOT e.completed
      GROUP BY e.id HAVING count(r.id) < e."totalSeats"`;
    where.id = { in: available.map((row) => row.id) };
  }
  const [total, savedCount] = await Promise.all([
    prisma.event.count({ where }),
    userId ? prisma.bookmark.count({ where: { userId, event: {
      status: "APPROVED", completed: false, endTime: { gt: new Date() },
    } } }) : 0,
  ]);
  const skip = (query.page - 1) * query.limit;
  const rows = await loadRows(where, query.limit, skip);
  const ctx = await userContext(userId, rows.map((r) => r.id));
  const out = rows.map((r) => serializeEvent(r, ctx));
  return {
    events: out,
    savedCount,
    total,
    page: query.page,
    limit: query.limit,
    totalPages: Math.max(1, Math.ceil(total / query.limit)),
  };
}

export async function listMyClubEvents(user: { id: string; role: string }) {
  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { id: true, role: true, coordinatorClubId: true },
  });
  if (!dbUser) throw new HttpError(401, "Account no longer exists");

  const where =
    dbUser.role === "PROCTOR"
      ? {}
      : dbUser.coordinatorClubId
      ? { clubId: dbUser.coordinatorClubId }
      : { organizerId: dbUser.id };

  const rows = await loadRows(where);
  const ctx = await userContext(dbUser.id, rows.map((r) => r.id));
  return rows.map((r) => serializeEvent(r, ctx));
}

export async function getEvent(id: string, userId?: string) {
  const rows = await loadRows({ id });
  if (!rows[0]) throw new HttpError(404, "Event not found");
  const ev = rows[0];
  if (ev.status !== "APPROVED") {
    if (!userId) throw new HttpError(404, "Event not found");
    const u = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, coordinatorClubId: true },
    });
    const isOwner = ev.organizerId === userId || u?.coordinatorClubId === ev.clubId;
    if (u?.role !== "PROCTOR" && !isOwner) throw new HttpError(404, "Event not found");
  }
  return serializeEvent(ev, await userContext(userId, [id]));
}

/* ---------- clash detection ---------- */

const clashDto = (
  c: { id: string; title: string; venue: string; startTime: Date; endTime: Date },
  start: Date,
  end: Date
) => ({
  id: c.id,
  title: c.title,
  venue: c.venue,
  startTimeIso: toLocalIso(c.startTime),
  endTimeIso: toLocalIso(c.endTime),
  overlapMinutes: Math.round(
    (Math.min(c.endTime.getTime(), end.getTime()) - Math.max(c.startTime.getTime(), start.getTime())) / 60000
  ),
});

/* ---------- registration ---------- */

export const registerBody = z.object({
  usn: z.string().trim().max(20).optional(),
  name: z.string().trim().max(80).optional(),
  teamName: z.string().trim().max(80).optional(),
  force: z.boolean().optional(),
});

export async function registerForEvent(userId: string, eventId: string, body: z.infer<typeof registerBody>) {
  const userRecord = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, coordinatorClubId: true, clashWarnings: true },
  });
  if (!userRecord) throw new HttpError(401, "Account not found");

  const result = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Event" WHERE id = ${eventId} FOR UPDATE`;
    const event = await tx.event.findUnique({ where: { id: eventId } });
    if (!event) throw new HttpError(404, "Event not found");
    if (event.status !== "APPROVED") throw new HttpError(400, "Event is not open for registration");
    if (event.organizerId === userId || (userRecord.coordinatorClubId && userRecord.coordinatorClubId === event.clubId)) {
      throw new HttpError(403, "Coordinators cannot register for their own club's event");
    }
    if (event.completed || event.endTime <= new Date()) throw new HttpError(400, "This event has already ended");

    const existing = await tx.registration.findUnique({ where: { userId_eventId: { userId, eventId } } });
    if (existing) throw new HttpError(409, "You are already registered for this event");

    const taken = await tx.registration.count({ where: { eventId } });
    if (taken >= event.totalSeats) throw new HttpError(409, "This event is sold out");

    const clashes = await tx.event.findMany({
      where: {
        id: { not: eventId },
        registrations: { some: { userId } },
        startTime: { lt: event.endTime },
        endTime: { gt: event.startTime },
      },
      select: { id: true, title: true, venue: true, startTime: true, endTime: true },
    });
    if (clashes.length && userRecord.clashWarnings && !body.force) {
      throw new HttpError(409, "Schedule clash detected", {
        code: "CLASH",
        clashes: clashes.map((c) => clashDto(c, event.startTime, event.endTime)),
      });
    }

    await tx.registration.create({
      data: { userId, eventId, usn: body.usn, name: body.name, teamName: body.teamName },
    });

    await tx.reminder.create({
      data: {
        userId,
        title: `Registered: ${event.title}`,
        category: "event",
        timeNotice: "Registration confirmed",
        eventDate: `${toDisplayDate(event.startTime).month} ${toDisplayDate(event.startTime).day} • ${toTimeRange(event.startTime, event.endTime).split(" - ")[0]}`,
        venue: event.venue,
      },
    });
    if (clashes.length && userRecord.clashWarnings) {
      await tx.reminder.create({
        data: {
          userId,
          title: `Schedule Conflict Alert: ${event.title} overlaps with ${clashes.map((c) => c.title).join(", ")}`,
          category: "urgent",
          timeNotice: "Action required",
          eventDate: toTimeRange(event.startTime, event.endTime),
          venue: "Overlapping sessions",
        },
      });
    }
    return { clashes: clashes.map((c) => clashDto(c, event.startTime, event.endTime)) };
  });
  return { registered: true, clashes: result.clashes, event: await getEvent(eventId, userId) };
}

export async function unregisterFromEvent(userId: string, eventId: string) {
  const { count } = await prisma.registration.deleteMany({ where: { userId, eventId } });
  if (!count) throw new HttpError(404, "You are not registered for this event");
  return { registered: false, event: await getEvent(eventId, userId) };
}

/* ---------- bookmarks ---------- */

export async function toggleBookmark(userId: string, eventId: string) {
  const existing = await prisma.bookmark.findUnique({ where: { userId_eventId: { userId, eventId } } });
  return setBookmark(userId, eventId, !existing);
}

export async function setBookmark(userId: string, eventId: string, on: boolean) {
  if (on) {
    const exists = await prisma.event.findUnique({ where: { id: eventId }, select: { id: true } });
    if (!exists) throw new HttpError(404, "Event not found");
    await prisma.bookmark.upsert({
      where: { userId_eventId: { userId, eventId } },
      create: { userId, eventId },
      update: {},
    });
  } else {
    await prisma.bookmark.deleteMany({ where: { userId, eventId } });
  }
  return { bookmarked: on };
}

/* ---------- coordinator CRUD ---------- */

const coordinatorSchema = z.object({ name: z.string(), role: z.string(), contact: z.string() });

export const eventBody = z.object({
  title: z.string().trim().min(3).max(150),
  clubId: z.string().min(1).optional(),
  category: z.enum(["technical", "cultural", "hardware", "sports", "volunteering", "recruitment"]),
  shortDesc: z.string().trim().min(1).max(300),
  fullDesc: z.string().trim().min(1),
  venue: z.string().trim().min(1).max(150),
  startTime: z.string().min(1),
  endTime: z.string().min(1),
  points: z.number().int().min(0).max(50).default(0),
  totalSeats: z.number().int().min(1).max(100000),
  eligibility: z.string().trim().min(1),
  entryFee: z.string().trim().default("Free Entry"),
  posterBg: z.string().trim().optional(),
  posterUrl: z.null().optional(),
  coordinators: z.array(coordinatorSchema).default([]),
  prerequisites: z.array(z.string()).default([]),
  submit: z.boolean().optional(),
});

function parseTimes(startTime: string, endTime: string) {
  const start = parseIst(startTime);
  const end = parseIst(endTime);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) throw new HttpError(400, "Invalid date/time");
  if (end <= start) throw new HttpError(400, "endTime must be after startTime");
  return { start, end };
}

export async function createEvent(
  user: { id: string; role: string },
  body: z.infer<typeof eventBody>
) {
  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { id: true, role: true, coordinatorClubId: true },
  });
  if (!dbUser) throw new HttpError(401, "Account not found");

  let targetClubId = body.clubId;
  if (dbUser.role === "COORDINATOR") {
    if (!dbUser.coordinatorClubId) {
      throw new HttpError(403, "You are not linked to any club yet. Ask a proctor to assign your club.");
    }
    if (targetClubId && targetClubId !== dbUser.coordinatorClubId) {
      throw new HttpError(403, "Coordinators can only create events for their assigned club");
    }
    targetClubId = dbUser.coordinatorClubId;
  }
  if (!targetClubId) throw new HttpError(400, "clubId is required");

  const club = await prisma.club.findUnique({ where: { id: targetClubId } });
  if (!club) throw new HttpError(400, "Unknown clubId");

  const { start, end } = parseTimes(body.startTime, body.endTime);
  const { startTime: _s, endTime: _e, submit, clubId: _cid, ...rest } = body;
  const created = await prisma.event.create({
    data: {
      ...rest,
      clubId: targetClubId,
      organizerId: dbUser.id,
      startTime: start,
      endTime: end,
      proposedPoints: body.points,
      points: body.points,
      status: submit ? "PENDING" : "DRAFT",
      posterBg: body.posterBg ?? undefined,
    },
  });
  return getEvent(created.id, dbUser.id);
}

export async function assertCanManage(eventId: string, user: { id: string; role: string }) {
  const ev = await prisma.event.findUnique({ where: { id: eventId } });
  if (!ev) throw new HttpError(404, "Event not found");
  if (user.role === "PROCTOR") return ev;

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { coordinatorClubId: true },
  });
  if (!dbUser?.coordinatorClubId || dbUser.coordinatorClubId !== ev.clubId) {
    throw new HttpError(403, "Coordinators can only manage their assigned club's events");
  }
  return ev;
}

export async function updateEvent(
  eventId: string,
  user: { id: string; role: string },
  body: Partial<z.infer<typeof eventBody>>
) {
  const ev = await assertCanManage(eventId, user);
  const { startTime: _start, endTime: _end, submit: _submit, ...changes } = body;
  const data: Prisma.EventUncheckedUpdateInput = { ...changes };

  if (user.role === "COORDINATOR") {
    if (body.clubId !== undefined && body.clubId !== ev.clubId) {
      throw new HttpError(403, "Coordinators cannot reassign events to another club");
    }
    delete data.clubId;
  } else if (body.clubId !== undefined) {
    const club = await prisma.club.findUnique({ where: { id: body.clubId } });
    if (!club) throw new HttpError(400, "Unknown clubId");
  }

  const start = body.startTime ? parseIst(body.startTime) : ev.startTime;
  const end = body.endTime ? parseIst(body.endTime) : ev.endTime;
  if (isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start) {
    throw new HttpError(400, "Invalid time range");
  }
  data.startTime = start;
  data.endTime = end;

  if (body.totalSeats !== undefined) {
    const taken = await prisma.registration.count({ where: { eventId } });
    if (body.totalSeats < taken) {
      throw new HttpError(400, `Already ${taken} registrations; seats can't go below that`);
    }
  }

  if (body.points !== undefined) {
    data.proposedPoints = body.points;
  }

  // Material edits to an APPROVED event by a coordinator send it back to PENDING
  const materialTimeChanged = start.getTime() !== ev.startTime.getTime() || end.getTime() !== ev.endTime.getTime();
  const materialVenueChanged = body.venue !== undefined && body.venue !== ev.venue;
  const materialPointsChanged = body.points !== undefined && body.points !== ev.proposedPoints;

  if (
    user.role !== "PROCTOR" &&
    ev.status === "APPROVED" &&
    (materialTimeChanged || materialVenueChanged || materialPointsChanged)
  ) {
    data.status = "PENDING";
    data.approvedPoints = null;
    data.rejectionReason = null;
  } else if (body.submit) {
    data.status = "PENDING";
    data.rejectionReason = null;
  } else if (ev.status === "REJECTED") {
    data.rejectionReason = null;
    data.status = "DRAFT";
  }

  await prisma.event.update({ where: { id: eventId }, data });
  if (body.posterUrl === null) await removeStoredFile(ev.posterUrl, "events");
  return getEvent(eventId, user.id);
}

export async function submitEventForApproval(eventId: string, user: { id: string; role: string }) {
  const ev = await assertCanManage(eventId, user);
  if (ev.status === "APPROVED") throw new HttpError(400, "Event is already approved");
  await prisma.event.update({
    where: { id: eventId },
    data: { status: "PENDING", rejectionReason: null },
  });
  return getEvent(eventId, user.id);
}

export async function setEventPoster(eventId: string, user: { id: string; role: string }, posterUrl: string) {
  const previous = await assertCanManage(eventId, user);
  await prisma.event.update({ where: { id: eventId }, data: { posterUrl } });
  await removeStoredFile(previous.posterUrl, "events");
  return getEvent(eventId, user.id);
}

export async function deleteEvent(eventId: string, user: { id: string; role: string }) {
  await assertCanManage(eventId, user);
  const removed = await prisma.event.delete({ where: { id: eventId } });
  await removeStoredFile(removed.posterUrl, "events");
}

export async function listRegistrations(eventId: string, user: { id: string; role: string }) {
  await assertCanManage(eventId, user);
  const rows = await prisma.registration.findMany({
    where: { eventId },
    orderBy: { createdAt: "asc" },
    include: { user: { select: { id: true, name: true, email: true, usn: true, branch: true, semester: true } } },
  });
  return rows.map((r) => ({
    id: r.id,
    registeredAt: r.createdAt,
    teamName: r.teamName,
    usn: r.usn ?? r.user.usn,
    name: r.name ?? r.user.name,
    email: r.user.email,
    branch: r.user.branch,
    semester: r.user.semester,
  }));
}

export async function completeEvent(eventId: string, user: { id: string; role: string }, attendeeIds: string[]) {
  const ev = await assertCanManage(eventId, user);
  if (ev.status !== "APPROVED" || ev.completed || ev.endTime > new Date()) {
    throw new HttpError(409, "Only finished, approved events can be completed once.");
  }
  const awardPoints = ev.approvedPoints ?? ev.points;
  const labels: Record<string, string> = {
    technical: "Technical",
    cultural: "Cultural",
    hardware: "Technical",
    sports: "Sports",
    volunteering: "Social Service",
    recruitment: "Club Activity",
  };
  const roster = { eventId, id: { in: attendeeIds } };
  const regs = await prisma.registration.findMany({
    where: roster,
    select: { userId: true, usn: true, user: { select: { name: true, usn: true } } },
  });
  if (regs.length !== attendeeIds.length) throw new HttpError(400, "Please confirm the current roster.");
  const club = await prisma.club.findUniqueOrThrow({ where: { id: ev.clubId }, select: { name: true } });

  // Render before claiming the event so a large roster does not hold a database lock.
  const awards: Array<{ id: string; userId: string; pdf: Buffer }> = [];
  for (const reg of regs) {
    const id = randomUUID();
    const pdf = await createCertificate({
      id, name: reg.user.name, usn: reg.user.usn ?? reg.usn, event: ev.title,
      club: club.name, points: awardPoints, completed: ev.endTime,
    });
    awards.push({ id, userId: reg.userId, pdf });
  }

  await prisma.$transaction(async (tx) => {
    const claimed = await tx.event.updateMany({
      where: {
        id: eventId, completed: false, status: "APPROVED", endTime: ev.endTime,
        title: ev.title, clubId: ev.clubId, points: ev.points, approvedPoints: ev.approvedPoints,
      },
      data: { completed: true },
    });
    if (!claimed.count || await tx.registration.count({ where: roster }) !== awards.length) {
      throw new HttpError(409, "The event changed. Please refresh the roster.");
    }
    await tx.activity.createMany({
      data: awards.map(({ id, userId }) => ({
        id, userId, eventId, title: ev.title, category: labels[ev.category] ?? "Other",
        date: ev.endTime, points: awardPoints, status: "verified" as const,
        proofUrl: "issued:" + id, proofMime: "application/pdf",
      })),
    });
    for (let i = 0; i < awards.length; i += 50) {
      await tx.issuedCertificate.createMany({
        data: awards.slice(i, i + 50).map(({ id, pdf }) => ({ activityId: id, pdf: new Uint8Array(pdf) })),
      });
    }
    await tx.reminder.createMany({
      data: awards.map(({ userId }) => ({
        userId, category: "portfolio" as const, title: `Certificate ready for ${ev.title}`,
        timeNotice: "View in Portfolio", eventDate: toDateOnly(ev.endTime), venue: club.name,
      })),
    });
  }, { timeout: 30000 });
  return { awarded: attendeeIds.length, points: awardPoints };
}
