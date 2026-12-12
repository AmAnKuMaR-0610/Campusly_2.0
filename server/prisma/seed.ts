import "dotenv/config";
import bcrypt from "bcrypt";
import { PrismaPg } from "@prisma/adapter-pg";
import { Prisma, PrismaClient } from "../src/generated/prisma/client";
import { MOCK_EVENTS, MOCK_ACTIVITIES, SEED_CLUBS, SEED_STALLS } from "./seed-data";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
const ist = (s: string) => new Date(`${s}+05:30`);

const ALIAS: Record<string, string> = {
  ROTARACT: "Rotaract Club BMSCE",
  "ROTARACT CLUB OF BMSCE": "Rotaract Club BMSCE",
};

// Only an explicitly selected local demonstration database may be reset.
async function main() {
  const url = new URL(process.env.DATABASE_URL!);
  if (process.env.CAMPUSLY_RESET_DEMO !== "yes" || process.env.NODE_ENV === "production" ||
      !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
      !["/campusly_demo", "/campusly_test"].includes(url.pathname) || url.search) {
    throw new Error("Seed refused. Use a dedicated local campusly_demo or campusly_test database and set CAMPUSLY_RESET_DEMO=yes.");
  }
  const anchor = new Date(process.env.CAMPUSLY_DEMO_NOW ?? Date.now());
  if (!Number.isFinite(anchor.getTime())) throw new Error("Invalid demo date.");
  const day = (offset: number) => new Date(anchor.getTime() + 19800000 + offset * 86400000).toISOString().slice(0, 10);
  const year = Number(day(0).slice(0, 4));
  const festDateRange = [day(1), day(5)].map((d) => ist(d + "T12:00:00").toLocaleDateString("en-GB", {
    day: "numeric", month: "short", timeZone: "Asia/Kolkata",
  })).join(" – ");
  // Wipe children first so seed is idempotent
  await prisma.auditLog.deleteMany();
  await prisma.stall.deleteMany();
  await prisma.squad.deleteMany();
  await prisma.reminder.deleteMany();
  await prisma.activity.deleteMany();
  await prisma.bookmark.deleteMany();
  await prisma.registration.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
  await prisma.club.deleteMany();

  const hash = (p: string) => bcrypt.hash(p, 10);
  const studentPwd = await hash("bmsce123");
  const coordPwd = await hash("coord123");
  const proctorPwd = await hash("proctor123");

  // 1. Proctor
  const proctor = await prisma.user.create({
    data: {
      name: "Dr. Suresh V. (Proctor)",
      email: "proctor.cse@bmsce.ac.in",
      branch: "CSE",
      password: proctorPwd,
      role: "PROCTOR",
    },
  });

  // 2. Students
  const rahul = await prisma.user.create({
    data: {
      name: "Rahul S.",
      email: "rahul.cs22@bmsce.ac.in",
      usn: "1BM22CS142",
      branch: "CSE",
      semester: 5,
      gradYear: year + 1,
      password: studentPwd,
      role: "STUDENT",
    },
  });
  const ananya = await prisma.user.create({
    data: {
      name: "Ananya M.",
      email: "ananya.is22@bmsce.ac.in",
      usn: "1BM22IS024",
      branch: "ISE",
      semester: 5,
      gradYear: year + 1,
      password: studentPwd,
      role: "STUDENT",
    },
  });
  const karthik = await prisma.user.create({
    data: {
      name: "Karthik Shenoy",
      email: "karthik.cs22@bmsce.ac.in",
      usn: "1BM22CS089",
      branch: "CSE",
      semester: 7,
      gradYear: year + 1,
      password: studentPwd,
      role: "STUDENT",
    },
  });
  await prisma.user.create({
    data: {
      name: "Sneha EC",
      email: "sneha.ec23@bmsce.ac.in",
      usn: "1BM23EC065",
      branch: "ECE",
      semester: 3,
      gradYear: year + 2,
      password: studentPwd,
      role: "STUDENT",
    },
  });

  // 3. Clubs + 1 Coordinator per club
  const clubs = new Map<string, string>(); // lowercase name -> id
  const clubCoords = new Map<string, string>(); // clubId -> coordinator userId

  for (const c of SEED_CLUBS) {
    const row = await prisma.club.create({
      data: {
        name: c.name,
        code: c.code,
        category: c.category,
        summary: c.summary,
        about: c.about,
        department: c.department,
        isRecruiting: c.recruitmentStatus !== "closed",
        slotsAvailable: c.slotsAvailable ?? null,
        established: c.established ?? null,
        memberCount: c.memberCount,
        themeKey: c.themeKey,
        accentColor: c.accentColor,
        bgStyle: c.bgStyle,
        leadCoordinator: c.leadCoordinator as unknown as Prisma.InputJsonValue,
        facultyAdvisor: c.facultyAdvisor as unknown as Prisma.InputJsonValue,
        openRoles: c.openRoles,
        flagshipFests: c.flagshipFests,
        socialLinks: c.socialLinks as unknown as Prisma.InputJsonValue,
      },
    });
    clubs.set(c.name.toLowerCase(), row.id);

    const coordEmail = `coord.${c.code.toLowerCase()}@bmsce.ac.in`;
    const coordUser = await prisma.user.create({
      data: {
        name: c.leadCoordinator.name,
        email: coordEmail,
        branch: c.department.startsWith("Mech") ? "MECH" : "CSE",
        semester: 6,
        gradYear: year + 1,
        password: coordPwd,
        role: "COORDINATOR",
        coordinatorClubId: row.id,
      },
    });
    clubCoords.set(row.id, coordUser.id);
  }

  // 4. Events (APPROVED from MOCK_EVENTS + PENDING / DRAFT / REJECTED samples)
  const eventIds = new Map<string, string>();
  for (const e of MOCK_EVENTS) {
    const raw = e.club.split("//")[0].trim();
    const clubName = (ALIAS[raw.toUpperCase()] ?? raw).toLowerCase();
    const clubId = clubs.get(clubName);
    if (!clubId) throw new Error(`No club for "${e.club}" (looked up "${clubName}")`);
    const organizerId = clubCoords.get(clubId)!;

    const row = await prisma.event.create({
      data: {
        title: e.title,
        department: e.club.split("//")[1]?.trim() || "",
        category: e.category,
        shortDesc: e.shortDesc,
        fullDesc: e.fullDesc,
        venue: e.venue,
        startTime: e.isLiveNow ? new Date(anchor.getTime() - 1800000) : ist(day(e.dayOffset) + e.startTimeIso),
        endTime: e.isLiveNow ? new Date(anchor.getTime() + 9000000) : ist(day(e.dayOffset + (e.id === "evt-1" ? 1 : 0)) + e.endTimeIso),
        points: e.points,
        proposedPoints: e.points,
        approvedPoints: e.points,
        isLiveNow: Boolean(e.isLiveNow),
        status: "APPROVED",
        totalSeats: e.totalSeats,
        eligibility: e.eligibility,
        entryFee: e.entryFee,
        posterBg: e.posterBg,
        coordinators: e.coordinators as unknown as Prisma.InputJsonValue,
        prerequisites: e.prerequisites ?? [],
        clubId,
        organizerId,
      },
    });
    eventIds.set(e.id, row.id);
  }

  const ieeeId = clubs.get("ieee bmsce")!;
  const bullzId = clubs.get("bullz racing")!;
  const protocolId = clubs.get("protocol")!;
  const aeroId = clubs.get("aero club")!;

  // Yesterday's roster lets a presenter demonstrate attendance without waiting.
  await prisma.event.create({
    data: {
      title: "IEEE Circuit Design Lab",
      category: "technical",
      shortDesc: "Build and test a simple sensor circuit.",
      fullDesc: "A practical introduction to breadboarding and sensor calibration.",
      venue: "Embedded Lab 201, PG Block",
      startTime: ist(day(-1) + "T09:00:00"),
      endTime: ist(day(-1) + "T11:00:00"),
      points: 5,
      proposedPoints: 5,
      approvedPoints: 5,
      status: "APPROVED",
      totalSeats: 20,
      eligibility: "All students",
      prerequisites: [],
      clubId: ieeeId,
      organizerId: clubCoords.get(ieeeId)!,
      registrations: { create: [{ userId: rahul.id }, { userId: ananya.id }] },
    },
  });

  await prisma.event.create({
    data: {
      title: "Edge AI & TinyML Bootcamp",
      category: "technical",
      shortDesc: "Deploy quantized neural nets onto ESP32-S3 microcontrollers.",
      fullDesc: "Hands-on hardware + ML workshop building voice wake-word models on edge microcontrollers.",
      venue: "Embedded Lab 201, PG Block",
      startTime: ist(day(4) + "T10:00:00"),
      endTime: ist(day(4) + "T15:00:00"),
      points: 15,
      proposedPoints: 15,
      status: "PENDING",
      totalSeats: 40,
      eligibility: "2nd & 3rd Year Students",
      entryFee: "Free Entry",
      posterBg: "from-indigo-600 via-blue-700 to-slate-900",
      coordinators: [{ name: "Karthik Rao", role: "IEEE Chair", contact: "coord.ieee@bmsce.ac.in" }] as unknown as Prisma.InputJsonValue,
      prerequisites: ["Laptop with USB-C cable"],
      clubId: ieeeId,
      organizerId: clubCoords.get(ieeeId)!,
    },
  });

  await prisma.event.create({
    data: {
      title: "Supersonic Nozzle & Rocketry Seminar",
      category: "hardware",
      shortDesc: "Introductory propulsion design session with aerospace alumni.",
      fullDesc: "Design principles for solid-propellant test stands, Mach diamonds, and CFD thermal simulation.",
      venue: "Seminar Hall 2, Mech Block",
      startTime: ist(day(6) + "T14:00:00"),
      endTime: ist(day(6) + "T17:00:00"),
      points: 10,
      proposedPoints: 10,
      status: "PENDING",
      totalSeats: 80,
      eligibility: "All Branches",
      entryFee: "Free Entry",
      posterBg: "from-sky-600 via-cyan-700 to-slate-900",
      coordinators: [{ name: "Arjun Menon", role: "Aero Lead", contact: "coord.aero@bmsce.ac.in" }] as unknown as Prisma.InputJsonValue,
      prerequisites: ["College ID mandatory"],
      clubId: aeroId,
      organizerId: clubCoords.get(aeroId)!,
    },
  });

  await prisma.event.create({
    data: {
      title: "Winter of Protocols: Systems Track (Draft)",
      category: "technical",
      shortDesc: "Multi-week kernel & networking reading group.",
      fullDesc: "Draft event prepared by Protocol coordinators before submitting for proctor review.",
      venue: "CSE Seminar Hall",
      startTime: ist(day(9) + "T16:00:00"),
      endTime: ist(day(9) + "T18:30:00"),
      points: 12,
      proposedPoints: 12,
      status: "DRAFT",
      totalSeats: 50,
      eligibility: "CSE & ISE Students",
      entryFee: "Free Entry",
      posterBg: "from-indigo-700 via-violet-700 to-zinc-900",
      coordinators: [{ name: "Adithya Rao", role: "President", contact: "coord.ptcl@bmsce.ac.in" }] as unknown as Prisma.InputJsonValue,
      prerequisites: ["C/Rust basics"],
      clubId: protocolId,
      organizerId: clubCoords.get(protocolId)!,
    },
  });

  const rejectedEvt = await prisma.event.create({
    data: {
      title: "Late-Night Track Karting Trials",
      category: "hardware",
      shortDesc: "Night-time EV kart testing on main ground perimeter.",
      fullDesc: "Driver selection and lap-time benchmarking on improvised track.",
      venue: "Main Sports Ground",
      startTime: ist(day(7) + "T20:00:00"),
      endTime: ist(day(7) + "T22:30:00"),
      points: 15,
      proposedPoints: 15,
      status: "REJECTED",
      rejectionReason: "Campus safety policy does not permit motorized track trials after 7:00 PM. Please reschedule to daytime hours.",
      totalSeats: 30,
      eligibility: "Team Members Only",
      entryFee: "Free Entry",
      posterBg: "from-amber-600 via-orange-700 to-stone-900",
      coordinators: [{ name: "Varun Nair", role: "Team Captain", contact: "coord.blz@bmsce.ac.in" }] as unknown as Prisma.InputJsonValue,
      prerequisites: ["Full-face helmet"],
      clubId: bullzId,
      organizerId: clubCoords.get(bullzId)!,
    },
  });

  // 5. Registrations & Bookmarks (include intentional overlap for Rahul so clash detection works out of the box)
  const hackId = eventIds.get("evt-1")!;
  const utsavId = eventIds.get("evt-2")!;
  await prisma.registration.create({ data: { userId: rahul.id, eventId: hackId, usn: rahul.usn, name: rahul.name } });
  await prisma.registration.create({ data: { userId: rahul.id, eventId: utsavId, usn: rahul.usn, name: rahul.name } });
  await prisma.registration.create({ data: { userId: ananya.id, eventId: eventIds.get("evt-12")!, usn: ananya.usn, name: ananya.name } });
  await prisma.registration.create({ data: { userId: karthik.id, eventId: hackId, usn: karthik.usn, name: karthik.name } });
  for (const id of ["evt-1", "evt-3"]) {
    await prisma.bookmark.create({ data: { userId: rahul.id, eventId: eventIds.get(id)! } });
  }

  // 6. Activities (verified = 32 pts, pending = 10 pts -> 42 pts logged, 4 certificates uploaded)
  for (const a of MOCK_ACTIVITIES) {
    await prisma.activity.create({
      data: {
        userId: rahul.id,
        title: a.title,
        category: a.category,
        date: ist(day(-7 * (MOCK_ACTIVITIES.indexOf(a) + 1)) + "T00:00:00"),
        points: a.points,
        status: a.status,
        role: a.role,
        proofUrl: a.proofUrl,
        proofMime: a.proofMime,
      },
    });
  }
  await prisma.activity.create({
    data: {
      userId: ananya.id,
      title: "PhaseShift Autonomous Drone Runner-up",
      category: "Technical",
      role: "Finalist",
      date: ist(day(-3) + "T00:00:00"),
      points: 15,
      status: "pending",
    },
  });

  // 7. Reminders & Squads
  await prisma.reminder.createMany({
    data: [
      { userId: rahul.id, title: "HackBMSCE: 24h Build Sprint starts soon", category: "event", timeNotice: "Upcoming", eventDate: `${day(1)} • 09:00 AM`, venue: "BSN Hall, Platinum Block" },
      { userId: rahul.id, title: "Utsav: Music audition registrations closing", category: "urgent", timeNotice: "Closes soon", eventDate: `${day(1)} • 10:30 AM`, venue: "Quadrangle Stage" },
      { userId: rahul.id, title: "VTU Inter-Collegiate Debate certificate submitted", category: "portfolio", timeNotice: "Pending verification", eventDate: "AICTE Activity Points (10 pts requested)", venue: "Dean Academics Portal", isRead: true },
    ],
  });

  await prisma.squad.createMany({
    data: [
      { authorId: rahul.id, eventName: "HackBMSCE: 24h Build Sprint", category: "hackathon", title: "Looking for FastAPI / Postgres dev for FinTech prototype", skillsNeeded: ["FastAPI", "PostgreSQL", "Tailwind"], slotsOpen: 1, contact: "@rahul_cs" },
      { authorId: ananya.id, eventName: "HackBMSCE: 24h Build Sprint", category: "design", title: "Need a Figma / UI designer with brutalist or modern sensibilities", skillsNeeded: ["Figma", "Prototyping", "User Research"], slotsOpen: 2, contact: "@ananya_ise" },
      { authorId: rahul.id, eventName: "Chassis & Powertrain Induction", category: "robotics", title: "Teammates interested in FS Electric telemetry", skillsNeeded: ["Embedded C", "CAN Bus", "Arduino"], slotsOpen: 1, contact: "@rahul_cs" },
    ],
  });

  // 8. Stalls (APPROVED + PENDING)
  for (const s of SEED_STALLS) {
    const clubId = s.clubName ? clubs.get(s.clubName.toLowerCase()) ?? null : null;
    const ownerId = s.ownerRole === "COORDINATOR" && clubId ? clubCoords.get(clubId)! : rahul.id;
    await prisma.stall.create({
      data: {
        stallNumber: s.stallNumber,
        festTitle: `Protocol Week ${year}`, festDateRange,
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
        clubId,
        ownerId,
        eventId: hackId,
      },
    });
  }

  await prisma.$executeRaw`SELECT setval('stall_number_seq', (SELECT MAX("stallNumber"::bigint) + 1 FROM "Stall"), false)`;

  // 9. Audit Logs
  await prisma.auditLog.createMany({
    data: [
      {
        actorId: proctor.id,
        action: "EVENT_APPROVED",
        targetType: "EVENT",
        targetId: hackId,
        oldPoints: 10,
        newPoints: 10,
        reason: "Approved flagship 24h hackathon.",
        metadata: { title: "HackBMSCE: 24h Build Sprint" },
      },
      {
        actorId: proctor.id,
        action: "EVENT_REJECTED",
        targetType: "EVENT",
        targetId: rejectedEvt.id,
        oldPoints: 15,
        newPoints: 0,
        reason: rejectedEvt.rejectionReason,
        metadata: { title: rejectedEvt.title },
      },
    ],
  });

  console.log(
    "Seeded cleanly.\nLogins:\n" +
      "  student     rahul.cs22@bmsce.ac.in / bmsce123\n" +
      "  coordinator coord.ieee@bmsce.ac.in / coord123 (one per club: coord.<code>@bmsce.ac.in)\n" +
      "  proctor     proctor.cse@bmsce.ac.in / proctor123"
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
