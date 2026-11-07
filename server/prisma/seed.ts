import "dotenv/config";
import bcrypt from "bcrypt";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { MOCK_EVENTS, MOCK_CLUBS, MOCK_ACTIVITIES } from "./seed-data";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
const ist = (s: string) => new Date(`${s}+05:30`);

// event "club" strings in the mock data -> club names
const ALIAS: Record<string, string> = { ROTARACT: "Rotaract Club BMSCE" };
const EXTRA_CLUBS = [
  ["IEEE BMSCE", "IEEE", "technical", "IEEE student branch: hackathons, workshops and technical talks.", "CSE / ECE / EEE"],
  ["Codex", "CDX", "technical", "Systems, cryptography and competitive programming community.", "CSE / ISE"],
  ["Sports Dept", "SPT", "sports", "Inter-department tournaments and VTU team selections.", "Campus-wide"],
  ["NSS", "NSS", "volunteering", "National Service Scheme: community and rural outreach.", "Campus-wide"],
  ["EDC", "EDC", "recruitment", "Entrepreneurship Development Cell: E-Summit and pitch nights.", "Campus-wide"],
  ["Aero Club", "AERO", "hardware", "Aerodynamics, CFD and UAV projects.", "Mech / Aero"],
  ["GDSC BMSCE", "GDSC", "technical", "Google Developer Student Club: cloud, AI and web.", "Campus-wide"],
] as const;

async function main() {
  // wipe (children first) so the seed can be re-run
  await prisma.squad.deleteMany(); await prisma.reminder.deleteMany(); await prisma.activity.deleteMany();
  await prisma.bookmark.deleteMany(); await prisma.registration.deleteMany(); await prisma.event.deleteMany();
  await prisma.club.deleteMany(); await prisma.user.deleteMany();

  const hash = (p: string) => bcrypt.hash(p, 10);
  const rahul = await prisma.user.create({ data: {
    name: "Rahul S.", email: "rahul.cs22@bmsce.ac.in", usn: "1BM22CS142", branch: "CSE", semester: 5, gradYear: 2026,
    password: await hash("bmsce123"), role: "STUDENT",
  }});
  const organizer = await prisma.user.create({ data: {
    name: "Event Organizer", email: "organizer@bmsce.ac.in", password: await hash("organizer123"), role: "ORGANIZER",
  }});
  await prisma.user.create({ data: { name: "Admin", email: "admin@bmsce.ac.in", password: await hash("admin12345"), role: "ADMIN" } });

  const clubs = new Map<string, string>(); // lowercase name -> id
  for (const c of MOCK_CLUBS) {
    const row = await prisma.club.create({ data: { name: c.name, code: c.code, category: c.category, summary: c.summary,
      department: c.department, recruitmentStatus: c.recruitmentStatus, slotsAvailable: c.slotsAvailable } });
    clubs.set(c.name.toLowerCase(), row.id);
  }
  for (const [name, code, category, summary, department] of EXTRA_CLUBS) {
    const row = await prisma.club.create({ data: { name, code, category, summary, department, recruitmentStatus: "open" } });
    clubs.set(name.toLowerCase(), row.id);
  }

  const eventIds = new Map<string, string>(); // mock id -> real id
  for (const e of MOCK_EVENTS) {
    const raw = e.club.split("//")[0].trim();
    const clubName = (ALIAS[raw.toUpperCase()] ?? raw).toLowerCase();
    const clubId = clubs.get(clubName);
    if (!clubId) throw new Error(`No club for "${e.club}" (looked up "${clubName}")`);
    const row = await prisma.event.create({ data: {
      title: e.title, category: e.category, shortDesc: e.shortDesc, fullDesc: e.fullDesc, venue: e.venue,
      startTime: ist(e.startTimeIso), endTime: ist(e.endTimeIso), points: e.points, totalSeats: e.totalSeats,
      eligibility: e.eligibility, entryFee: e.entryFee, posterBg: e.posterBg,
      coordinators: e.coordinators, prerequisites: e.prerequisites ?? [], clubId, organizerId: organizer.id,
    }});
    eventIds.set(e.id, row.id);
  }

  // Rahul: registered for HackBMSCE, bookmarked two events (as in the UI mock)
  await prisma.registration.create({ data: { userId: rahul.id, eventId: eventIds.get("evt-1")!, usn: rahul.usn, name: rahul.name } });
  for (const id of ["evt-1", "evt-3"]) await prisma.bookmark.create({ data: { userId: rahul.id, eventId: eventIds.get(id)! } });

  for (const a of MOCK_ACTIVITIES)
    await prisma.activity.create({ data: { userId: rahul.id, title: a.title, category: a.category, date: ist(`${a.date}T00:00:00`),
      points: a.points, status: a.status, role: a.id === "act-2" ? "Lead" : "Participant" } });

  await prisma.reminder.createMany({ data: [
    { userId: rahul.id, title: "HackBMSCE: 24h Build Sprint starts tomorrow", category: "event", timeNotice: "Starts in 18 hours", eventDate: "Oct 24 • 09:00 AM", venue: "BSN Hall, Platinum Block" },
    { userId: rahul.id, title: "Utsav 2026: Music audition registrations closing", category: "urgent", timeNotice: "Closes in 2 days", eventDate: "Oct 24 • 10:30 AM", venue: "Quadrangle Stage" },
    { userId: rahul.id, title: "Submit participation certificate for IEEE Extreme Hackathon", category: "portfolio", timeNotice: "Pending verification", eventDate: "AICTE Activity Points (+20 pts)", venue: "Dean Academics Portal", isRead: true },
  ]});

  await prisma.squad.createMany({ data: [
    { authorId: rahul.id, eventName: "HackBMSCE: 24h Build Sprint", category: "hackathon", title: "Looking for FastAPI / Postgres dev for FinTech prototype", skillsNeeded: ["FastAPI", "PostgreSQL", "Tailwind"], slotsOpen: 1, contact: "@rahul_cs" },
    { authorId: rahul.id, eventName: "Chassis & Powertrain Induction", category: "robotics", title: "Teammates interested in FS Electric telemetry", skillsNeeded: ["Embedded C", "CAN Bus", "Arduino"], slotsOpen: 1, contact: "@rahul_cs" },
  ]});

  console.log("Seeded. Logins:\n  student   rahul.cs22@bmsce.ac.in / bmsce123\n  organizer organizer@bmsce.ac.in / organizer123\n  admin     admin@bmsce.ac.in / admin12345");
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
