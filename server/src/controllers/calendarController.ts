import { RequestHandler } from "express";
import { prisma } from "../config/db";
import { serializeEvent } from "../services/eventService";
import { toLocalIso } from "../utils/time";

async function myEvents(userId: string) {
  const rows = await prisma.event.findMany({
    where: { registrations: { some: { userId } } },
    orderBy: { startTime: "asc" },
    include: { club: true, _count: { select: { registrations: true } } },
  });
  const marks = await prisma.bookmark.findMany({ where: { userId }, select: { eventId: true } });
  const ctx = { registered: new Set(rows.map((r) => r.id)), bookmarked: new Set(marks.map((m) => m.eventId)) };
  return { rows, events: rows.map((r) => serializeEvent(r, ctx)) };
}

/** Registered events + every overlapping pair, for the My Calendar page */
export const mine: RequestHandler = async (req, res) => {
  const { rows, events } = await myEvents(req.user!.id);
  const conflicts: Array<{ a: string; b: string; overlapMinutes: number }> = [];
  for (let i = 0; i < rows.length; i++)
    for (let j = i + 1; j < rows.length; j++) {
      const a = rows[i], b = rows[j];
      if (a.startTime < b.endTime && a.endTime > b.startTime) {
        const mins = (Math.min(a.endTime.getTime(), b.endTime.getTime()) - Math.max(a.startTime.getTime(), b.startTime.getTime())) / 60000;
        conflicts.push({ a: a.id, b: b.id, overlapMinutes: Math.round(mins) });
      }
    }
  res.json({ events, conflicts, count: events.length });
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
void toLocalIso;
