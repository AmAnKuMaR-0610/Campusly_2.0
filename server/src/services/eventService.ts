import { z } from "zod";
import { prisma } from "../config/db";
import { HttpError } from "../utils/httpError";
import { parseIst, toDateOnly, toDisplayDate, toLocalIso, toTimeRange } from "../utils/time";

/* ---------- shape returned to the frontend (matches client/src/types CampusEvent) ---------- */

type EventRow = Awaited<ReturnType<typeof loadRows>>[number];

const loadRows = (where: object) =>
  prisma.event.findMany({
    where,
    orderBy: { startTime: "asc" },
    include: { club: true, _count: { select: { registrations: true } } },
  });

export function serializeEvent(
  e: EventRow,
  ctx: { registered: Set<string>; bookmarked: Set<string> }
) {
  const seatsLeft = Math.max(0, e.totalSeats - e._count.registrations);
  return {
    id: e.id,
    title: e.title,
    club: e.club.name,
    clubId: e.clubId,
    category: e.category,
    date: toDateOnly(e.startTime),
    displayDate: toDisplayDate(e.startTime),
    time: toTimeRange(e.startTime, e.endTime),
    startTimeIso: toLocalIso(e.startTime),
    endTimeIso: toLocalIso(e.endTime),
    venue: e.venue,
    points: e.points,
    seatsLeft,
    totalSeats: e.totalSeats,
    isRegistered: ctx.registered.has(e.id),
    isBookmarked: ctx.bookmarked.has(e.id),
    registrationStatus: seatsLeft === 0 ? "sold_out" : seatsLeft <= 10 ? "closing_soon" : "open",
    shortDesc: e.shortDesc,
    fullDesc: e.fullDesc,
    eligibility: e.eligibility,
    entryFee: e.entryFee,
    posterBg: e.posterBg,
    coordinators: e.coordinators,
    prerequisites: e.prerequisites,
    completed: e.completed,
  };
}

async function userContext(userId: string | undefined, eventIds: string[]) {
  if (!userId) return { registered: new Set<string>(), bookmarked: new Set<string>() };
  const [regs, marks] = await Promise.all([
    prisma.registration.findMany({ where: { userId, eventId: { in: eventIds } }, select: { eventId: true } }),
    prisma.bookmark.findMany({ where: { userId, eventId: { in: eventIds } }, select: { eventId: true } }),
  ]);
  return { registered: new Set(regs.map((r) => r.eventId)), bookmarked: new Set(marks.map((m) => m.eventId)) };
}

/* ---------- queries ---------- */

export const listQuery = z.object({
  category: z.string().optional(),
  q: z.string().trim().optional(),
  hasSeats: z.enum(["true", "false"]).optional(),
  highPoints: z.enum(["true", "false"]).optional(),
  saved: z.enum(["true", "false"]).optional(),
  from: z.string().optional(),
  to: z.string().optional(),
});

export async function listEvents(query: z.infer<typeof listQuery>, userId?: string) {
  const where: any = {};
  if (query.category && query.category !== "all") where.category = query.category;
  if (query.highPoints === "true") where.points = { gte: 12 };
  if (query.from || query.to) {
    where.startTime = {
      ...(query.from ? { gte: parseIst(query.from) } : {}),
      ...(query.to ? { lte: parseIst(query.to) } : {}),
    };
  }
  if (query.q) {
    where.OR = [
      { title: { contains: query.q, mode: "insensitive" } },
      { shortDesc: { contains: query.q, mode: "insensitive" } },
      { club: { name: { contains: query.q, mode: "insensitive" } } },
    ];
  }
  if (query.saved === "true") {
    if (!userId) throw new HttpError(401, "Log in to see saved events");
    where.bookmarks = { some: { userId } };
  }

  const rows = await loadRows(where);
  const ctx = await userContext(userId, rows.map((r) => r.id));
  let out = rows.map((r) => serializeEvent(r, ctx));
  if (query.hasSeats === "true") out = out.filter((e) => e.seatsLeft > 0);
  return out;
}

export async function getEvent(id: string, userId?: string) {
  const rows = await loadRows({ id });
  if (!rows[0]) throw new HttpError(404, "Event not found");
  return serializeEvent(rows[0], await userContext(userId, [id]));
}

/* ---------- clash detection ---------- */

/** Events the user is registered for that overlap [start, end). Overlap: a.start < b.end && a.end > b.start */
export async function findClashes(userId: string, start: Date, end: Date, excludeEventId?: string) {
  return prisma.event.findMany({
    where: {
      id: excludeEventId ? { not: excludeEventId } : undefined,
      registrations: { some: { userId } },
      startTime: { lt: end },
      endTime: { gt: start },
    },
    select: { id: true, title: true, venue: true, startTime: true, endTime: true },
  });
}

const clashDto = (c: { id: string; title: string; venue: string; startTime: Date; endTime: Date }, start: Date, end: Date) => ({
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
  force: z.boolean().optional(), // user confirmed registering despite a clash
});

export async function registerForEvent(userId: string, eventId: string, body: z.infer<typeof registerBody>) {
  const result = await prisma.$transaction(async (tx) => {
    // Lock the event row so two students can't take the last seat at the same time
    await tx.$queryRaw`SELECT id FROM "Event" WHERE id = ${eventId} FOR UPDATE`;
    const event = await tx.event.findUnique({ where: { id: eventId } });
    if (!event) throw new HttpError(404, "Event not found");
    if (event.endTime < new Date()) throw new HttpError(400, "This event has already ended");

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
    if (clashes.length && !body.force) {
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
    if (clashes.length) {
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

/* ---------- organizer CRUD ---------- */

const coordinator = z.object({ name: z.string(), role: z.string(), contact: z.string() });

export const eventBody = z.object({
  title: z.string().trim().min(3).max(150),
  clubId: z.string().min(1),
  category: z.enum(["technical", "cultural", "hardware", "sports", "volunteering", "recruitment"]),
  shortDesc: z.string().trim().min(1).max(300),
  fullDesc: z.string().trim().min(1),
  venue: z.string().trim().min(1).max(150),
  startTime: z.string().min(1), // "2026-10-24T09:00:00" (IST) or ISO with offset
  endTime: z.string().min(1),
  points: z.number().int().min(0).max(100).default(0),
  totalSeats: z.number().int().min(1).max(100000),
  eligibility: z.string().trim().min(1),
  entryFee: z.string().trim().default("Free Entry"),
  posterBg: z.string().trim().optional(),
  coordinators: z.array(coordinator).default([]),
  prerequisites: z.array(z.string()).default([]),
});

function parseTimes(startTime: string, endTime: string) {
  const start = parseIst(startTime);
  const end = parseIst(endTime);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) throw new HttpError(400, "Invalid date/time");
  if (end <= start) throw new HttpError(400, "endTime must be after startTime");
  return { start, end };
}

export async function createEvent(organizerId: string, body: z.infer<typeof eventBody>) {
  const { start, end } = parseTimes(body.startTime, body.endTime);
  const club = await prisma.club.findUnique({ where: { id: body.clubId } });
  if (!club) throw new HttpError(400, "Unknown clubId");
  const { startTime: _s, endTime: _e, ...rest } = body;
  const created = await prisma.event.create({
    data: { ...rest, startTime: start, endTime: end, organizerId, posterBg: body.posterBg ?? undefined },
  });
  return getEvent(created.id, organizerId);
}

async function assertCanManage(eventId: string, user: { id: string; role: string }) {
  const ev = await prisma.event.findUnique({ where: { id: eventId } });
  if (!ev) throw new HttpError(404, "Event not found");
  if (user.role !== "ADMIN" && ev.organizerId !== user.id) throw new HttpError(403, "You can only manage your own events");
  return ev;
}

export async function updateEvent(eventId: string, user: { id: string; role: string }, body: Partial<z.infer<typeof eventBody>>) {
  const ev = await assertCanManage(eventId, user);
  const data: any = { ...body };
  delete data.startTime;
  delete data.endTime;
  const start = body.startTime ? parseIst(body.startTime) : ev.startTime;
  const end = body.endTime ? parseIst(body.endTime) : ev.endTime;
  if (isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start) throw new HttpError(400, "Invalid time range");
  data.startTime = start;
  data.endTime = end;
  if (body.totalSeats !== undefined) {
    const taken = await prisma.registration.count({ where: { eventId } });
    if (body.totalSeats < taken) throw new HttpError(400, `Already ${taken} registrations; seats can't go below that`);
  }
  await prisma.event.update({ where: { id: eventId }, data });
  return getEvent(eventId, user.id);
}

export async function deleteEvent(eventId: string, user: { id: string; role: string }) {
  await assertCanManage(eventId, user);
  await prisma.event.delete({ where: { id: eventId } });
}

export async function listRegistrations(eventId: string, user: { id: string; role: string }) {
  await assertCanManage(eventId, user);
  const rows = await prisma.registration.findMany({
    where: { eventId },
    orderBy: { createdAt: "asc" },
    include: { user: { select: { id: true, name: true, email: true, usn: true, branch: true, semester: true } } },
  });
  return rows.map((r) => ({
    id: r.id, registeredAt: r.createdAt, teamName: r.teamName, usn: r.usn ?? r.user.usn, name: r.name ?? r.user.name,
    email: r.user.email, branch: r.user.branch, semester: r.user.semester,
  }));
}

/** After the event: gives every registered student a verified activity entry with the event's points. Safe to call twice. */
export async function completeEvent(eventId: string, user: { id: string; role: string }) {
  const ev = await assertCanManage(eventId, user);
  if (ev.startTime > new Date()) throw new HttpError(400, "Event hasn't started yet");
  const regs = await prisma.registration.findMany({ where: { eventId }, select: { userId: true } });
  const labels: Record<string, string> = {
    technical: "Technical", cultural: "Cultural", hardware: "Technical", sports: "Sports",
    volunteering: "Social Service", recruitment: "Club Activity",
  };
  await prisma.$transaction([
    ...regs.map((r) =>
      prisma.activity.upsert({
        where: { userId_eventId: { userId: r.userId, eventId } },
        create: {
          userId: r.userId, eventId, title: ev.title, category: labels[ev.category] ?? "Other",
          date: ev.startTime, points: ev.points, status: "verified",
        },
        update: {},
      })
    ),
    prisma.event.update({ where: { id: eventId }, data: { completed: true } }),
  ]);
  return { awarded: regs.length, points: ev.points };
}
