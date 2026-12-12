import { RequestHandler } from "express";
import { z } from "zod";
import { prisma } from "../config/db";
import { serializeEvent } from "../services/eventService";
import { HttpError } from "../utils/httpError";
import { toDateOnly, toDisplayDate, toLocalIso, toTimeRange } from "../utils/time";

function formatDuration(mins: number) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

function dayNameIst(d: Date) {
  return new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", weekday: "long" }).format(d);
}

async function myEvents(userId: string) {
  const regs = await prisma.registration.findMany({
    where: { userId },
    include: {
      event: {
        include: { club: true, _count: { select: { registrations: true } } },
      },
    },
  });
  regs.sort((a, b) => a.event.startTime.getTime() - b.event.startTime.getTime());
  const rows = regs.map((r) => r.event);
  const reminderByEventId = new Map(regs.map((r) => [r.eventId, r.reminderEnabled]));
  const marks = await prisma.bookmark.findMany({ where: { userId }, select: { eventId: true } });
  const ctx = {
    registered: new Set(rows.map((r) => r.id)),
    bookmarked: new Set(marks.map((m) => m.eventId)),
  };
  return { rows, events: rows.map((r) => serializeEvent(r, ctx)), reminderByEventId, marks };
}

/** Full calendar timeline, KPIs, conflicts, and past attended summary */
export const mine: RequestHandler = async (req, res) => {
  const userId = req.user!.id;
  const [{ rows, events, reminderByEventId, marks }, activities] = await Promise.all([
    myEvents(userId),
    prisma.activity.findMany({ where: { userId }, orderBy: { date: "desc" } }),
  ]);

  const conflicts: Array<{
    a: string;
    b: string;
    aTitle: string;
    bTitle: string;
    overlapMinutes: number;
    overlapLabel: string;
  }> = [];

  const overlapBySecondEvent = new Map<string, { eventId: string; title: string; overlapMinutes: number; overlapLabel: string }>();

  for (let i = 0; i < rows.length; i++) {
    for (let j = i + 1; j < rows.length; j++) {
      const a = rows[i];
      const b = rows[j];
      if (a.startTime < b.endTime && a.endTime > b.startTime) {
        const mins = Math.round(
          (Math.min(a.endTime.getTime(), b.endTime.getTime()) - Math.max(a.startTime.getTime(), b.startTime.getTime())) / 60000
        );
        const label = formatDuration(mins);
        conflicts.push({
          a: a.id,
          b: b.id,
          aTitle: a.title,
          bTitle: b.title,
          overlapMinutes: mins,
          overlapLabel: label,
        });
        if (!overlapBySecondEvent.has(b.id)) {
          overlapBySecondEvent.set(b.id, { eventId: a.id, title: a.title, overlapMinutes: mins, overlapLabel: label });
        }
      }
    }
  }

  const regIds = new Set(rows.map((r) => r.id));
  const savedOnlyIds = marks.map((m) => m.eventId).filter((id) => !regIds.has(id));
  const savedOnlyRows =
    savedOnlyIds.length > 0
      ? await prisma.event.findMany({
          where: { id: { in: savedOnlyIds }, status: "APPROVED" },
          orderBy: { startTime: "asc" },
          include: { club: true, _count: { select: { registrations: true } } },
        })
      : [];

  const upcomingTimeline = [
    ...rows.map((e) => {
      const overlap = overlapBySecondEvent.get(e.id) ?? null;
      return {
        id: e.id,
        eventId: e.id,
        title: e.title,
        club: e.club.name,
        department: e.department || e.club.department,
        category: e.category,
        displayDate: toDisplayDate(e.startTime),
        dayName: dayNameIst(e.startTime),
        date: toDateOnly(e.startTime),
        time: toTimeRange(e.startTime, e.endTime),
        startTimeIso: toLocalIso(e.startTime),
        endTimeIso: toLocalIso(e.endTime),
        venue: e.venue,
        points: e.approvedPoints ?? e.points,
        slotStatus: overlap ? ("overlap" as const) : ("confirmed" as const),
        overlapWith: overlap,
        reminderEnabled: reminderByEventId.get(e.id) ?? false,
      };
    }),
    ...savedOnlyRows.map((e) => ({
      id: e.id,
      eventId: e.id,
      title: e.title,
      club: e.club.name,
      department: e.department || e.club.department,
      category: e.category,
      displayDate: toDisplayDate(e.startTime),
      dayName: dayNameIst(e.startTime),
      date: toDateOnly(e.startTime),
      time: toTimeRange(e.startTime, e.endTime),
      startTimeIso: toLocalIso(e.startTime),
      endTimeIso: toLocalIso(e.endTime),
      venue: e.venue,
      points: e.approvedPoints ?? e.points,
      slotStatus: "saved" as const,
      overlapWith: null,
      reminderEnabled: false,
    })),
  ].sort((a, b) => a.startTimeIso.localeCompare(b.startTimeIso));

  const pastAttended = activities
    .filter((a) => a.points > 0 && (a.status === "verified" || a.status === "pending"))
    .map((a) => ({
      id: a.id,
      eventId: a.eventId,
      title: a.title,
      club: a.category.toUpperCase(),
      department: a.role,
      category: a.category.toLowerCase(),
      displayDate: toDisplayDate(a.date),
      dayName: dayNameIst(a.date),
      date: toDateOnly(a.date),
      time: "Completed",
      startTimeIso: toLocalIso(a.date),
      endTimeIso: toLocalIso(a.date),
      venue: "BMSCE Campus",
      points: a.points,
      slotStatus: "attended" as const,
      overlapWith: null,
      reminderEnabled: false,
      activityStatus: a.status,
    }));

  const nextRow = rows[0] ?? null;
  const loggedPoints = activities
    .filter((a) => a.status === "verified" || a.status === "pending")
    .reduce((s, a) => s + a.points, 0);
  const verifiedCertificatesCount = activities.filter((a) => a.status === "verified").length;

  res.json({
    events,
    conflicts,
    count: events.length,
    kpi: {
      nextEvent: nextRow
        ? {
            id: nextRow.id,
            title: nextRow.title,
            dayName: dayNameIst(nextRow.startTime),
            displayDate: toDisplayDate(nextRow.startTime),
            startTime: toTimeRange(nextRow.startTime, nextRow.endTime).split(" - ")[0],
            venue: nextRow.venue,
            seatLabel: `Confirmed Seat (${nextRow.venue.split(",").pop()?.trim() || "Main Campus"})`,
          }
        : null,
      conflictCount: conflicts.length,
      firstConflict: conflicts[0] ?? null,
      completedCount: pastAttended.length,
      loggedPoints,
      verifiedCertificatesCount,
      allVerified: pastAttended.length > 0 && activities.every((a) => a.status !== "rejected"),
    },
    timeline: upcomingTimeline,
    pastAttended,
  });
};

export const resolveClash: RequestHandler = async (req, res) => {
  const b = z
    .object({
      keepEventId: z.string().min(1),
      dropEventId: z.string().min(1),
    })
    .parse(req.body);
  if (b.keepEventId === b.dropEventId) throw new HttpError(400, "Choose two different events");

  const userId = req.user!.id;
  await prisma.$transaction(async (tx) => {
    await tx.registration.deleteMany({ where: { userId, eventId: b.dropEventId } });
    await tx.bookmark.deleteMany({ where: { userId, eventId: b.dropEventId } });
  });

  res.json({ ok: true, keptEventId: b.keepEventId, droppedEventId: b.dropEventId });
};

export const toggleReminder: RequestHandler = async (req, res) => {
  const eventId = req.params.id as string;
  const userId = req.user!.id;

  const reg = await prisma.registration.findUnique({
    where: { userId_eventId: { userId, eventId } },
    include: { event: true },
  });
  if (!reg) {
    throw new HttpError(404, "Register for this session first to set a reminder");
  }

  const next = !reg.reminderEnabled;
  await prisma.registration.update({
    where: { id: reg.id },
    data: { reminderEnabled: next },
  });

  if (next) {
    await prisma.reminder.create({
      data: {
        userId,
        title: `Reminder set: ${reg.event.title}`,
        category: "event",
        timeNotice: "1 hour before start",
        eventDate: `${toDisplayDate(reg.event.startTime).month} ${toDisplayDate(reg.event.startTime).day} • ${toTimeRange(reg.event.startTime, reg.event.endTime).split(" - ")[0]}`,
        venue: reg.event.venue,
      },
    });
  }

  res.json({ eventId, reminderEnabled: next });
};

const ics = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (s: string) => s.replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n");

/** .ics export. The frontend should fetch() this with the auth header and save the blob. */
export const exportIcs: RequestHandler = async (req, res) => {
  const { rows } = await myEvents(req.user!.id);
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Campusly//BMSCE//EN", "CALSCALE:GREGORIAN",
    ...rows.flatMap((e) => [
      "BEGIN:VEVENT", `UID:${e.id}@campusly`, `DTSTAMP:${ics(new Date())}`,
      `DTSTART:${ics(e.startTime)}`, `DTEND:${ics(e.endTime)}`,
      `SUMMARY:${esc(e.title)}`, `LOCATION:${esc(e.venue)}`, `DESCRIPTION:${esc(`${e.club.name} - ${e.shortDesc}`)}`,
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
  ];
  res.setHeader("Content-Type", "text/calendar; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="campusly-schedule.ics"');
  res.send(lines.join("\r\n"));
};
