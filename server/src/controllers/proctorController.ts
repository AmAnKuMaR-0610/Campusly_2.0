import type { Prisma } from "../generated/prisma/client";
import { RequestHandler } from "express";
import { z } from "zod";
import { prisma } from "../config/db";
import { HttpError } from "../utils/httpError";
import { serializeEvent } from "../services/eventService";
import { toDateOnly } from "../utils/time";
import { validateUsnBranchMatch } from "../utils/profileValidation";

const pageQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

export const pendingEvents: RequestHandler = async (req, res) => {
  const { page, limit } = pageQuery.parse(req.query);
  const where = { status: "PENDING" as const };
  const total = await prisma.event.count({ where });
  const rows = await prisma.event.findMany({
    where,
    orderBy: { createdAt: "asc" },
    take: limit,
    skip: (page - 1) * limit,
    include: {
      club: true,
      organizer: { select: { id: true, name: true, email: true } },
      _count: { select: { registrations: true } },
    },
  });

  const emptyCtx = { registered: new Set<string>(), bookmarked: new Set<string>() };
  res.json({
    events: rows.map((r) => ({
      ...serializeEvent(r, emptyCtx),
      organizer: r.organizer,
    })),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
};

export const decideEvent: RequestHandler = async (req, res) => {
  const body = z
    .object({
      decision: z.enum(["APPROVED", "REJECTED"]),
      approvedPoints: z.coerce.number().int().min(0).max(50).optional(),
      reason: z.string().trim().max(500).optional(),
    })
    .parse(req.body);

  if (body.decision === "REJECTED" && (!body.reason || body.reason.length < 3)) {
    throw new HttpError(400, "A rejection reason (at least 3 characters) is required");
  }

  const ev = await prisma.event.findUnique({ where: { id: req.params.id as string } });
  if (!ev) throw new HttpError(404, "Event not found");

  const finalPoints =
    body.decision === "APPROVED" ? (body.approvedPoints ?? ev.proposedPoints) : 0;

  const updated = await prisma.$transaction(async (tx) => {
    const u = await tx.event.update({
      where: { id: ev.id, status: "PENDING" },
      data: {
        status: body.decision,
        approvedPoints: body.decision === "APPROVED" ? finalPoints : null,
        points: body.decision === "APPROVED" ? finalPoints : ev.points,
        rejectionReason: body.decision === "REJECTED" ? body.reason! : null,
      },
      include: { club: true, _count: { select: { registrations: true } } },
    });

    await tx.auditLog.create({
      data: {
        actorId: req.user!.id,
        action: body.decision === "APPROVED" ? "EVENT_APPROVED" : "EVENT_REJECTED",
        targetType: "EVENT",
        targetId: ev.id,
        oldPoints: ev.proposedPoints,
        newPoints: finalPoints,
        reason: body.reason ?? null,
        metadata: { title: ev.title, club: u.club.name },
      },
    });

    await tx.reminder.create({
      data: {
        userId: ev.organizerId,
        title:
          body.decision === "APPROVED"
            ? `Event Approved: ${ev.title} (+${finalPoints} pts)`
            : `Event Rejected: ${ev.title}`,
        category: body.decision === "APPROVED" ? "event" : "urgent",
        timeNotice: body.decision === "APPROVED" ? "Now live on feed" : "Action required",
        eventDate: body.reason ? body.reason.slice(0, 60) : "Proctor Review Complete",
        venue: ev.venue,
      },
    });

    return u;
  });

  const emptyCtx = { registered: new Set<string>(), bookmarked: new Set<string>() };
  res.json({ event: serializeEvent(updated, emptyCtx) });
};

export const pendingActivities: RequestHandler = async (req, res) => {
  const { page, limit } = pageQuery.parse(req.query);
  const where = { status: "pending" as const };
  const total = await prisma.activity.count({ where });
  const rows = await prisma.activity.findMany({
    where,
    orderBy: { date: "asc" },
    take: limit,
    skip: (page - 1) * limit,
    include: {
      user: { select: { id: true, name: true, usn: true, email: true, branch: true, semester: true } },
    },
  });

  res.json({
    activities: rows.map((r) => ({
      id: r.id,
      title: r.title,
      category: r.category,
      role: r.role,
      date: toDateOnly(r.date),
      points: r.points,
      status: r.status,
      hasProof: Boolean(r.proofUrl),
      proofMime: r.proofMime,
      student: r.user,
    })),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
};

export const decideActivity: RequestHandler = async (req, res) => {
  const body = z
    .object({
      status: z.enum(["verified", "rejected"]),
      points: z.coerce.number().int().min(0).max(50).optional(),
      reason: z.string().trim().max(500).optional(),
    })
    .parse(req.body);

  if (body.status === "rejected" && (!body.reason || body.reason.length < 3)) {
    throw new HttpError(400, "Please provide a short rejection reason");
  }

  const act = await prisma.activity.findUnique({ where: { id: req.params.id as string } });
  if (!act) throw new HttpError(404, "Activity not found");

  const nextPoints = body.status === "verified" ? (body.points ?? act.points) : 0;

  const updated = await prisma.$transaction(async (tx) => {
    const u = await tx.activity.update({
      where: { id: act.id, status: "pending" },
      data: {
        status: body.status,
        points: body.status === "verified" ? nextPoints : act.points,
        rejectionReason: body.status === "rejected" ? body.reason! : null,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: req.user!.id,
        action: body.status === "verified" ? "ACTIVITY_VERIFIED" : "ACTIVITY_REJECTED",
        targetType: "ACTIVITY",
        targetId: act.id,
        oldPoints: act.points,
        newPoints: nextPoints,
        reason: body.reason ?? null,
        metadata: { title: act.title, studentId: act.userId },
      },
    });

    await tx.reminder.create({
      data: {
        userId: act.userId,
        title:
          body.status === "verified"
            ? `Activity Verified: ${act.title} (+${nextPoints} pts)`
            : `Activity Rejected: ${act.title}`,
        category: body.status === "verified" ? "portfolio" : "urgent",
        timeNotice: body.status === "verified" ? "Points credited" : "Needs correction",
        eventDate: body.reason ?? `${nextPoints} AICTE Points`,
        venue: "Proctor Verification Desk",
      },
    });

    return u;
  });

  res.json({
    activity: {
      id: updated.id,
      title: updated.title,
      category: updated.category,
      role: updated.role,
      date: toDateOnly(updated.date),
      points: updated.points,
      status: updated.status,
      hasProof: Boolean(updated.proofUrl),
      proofMime: updated.proofMime,
      rejectionReason: updated.rejectionReason,
    },
  });
};

export const pendingStalls: RequestHandler = async (req, res) => {
  const { page, limit } = pageQuery.parse(req.query);
  const where = { status: "PENDING" as const };
  const total = await prisma.stall.count({ where });
  const rows = await prisma.stall.findMany({
    where,
    orderBy: { createdAt: "asc" },
    take: limit,
    skip: (page - 1) * limit,
    include: {
      club: { select: { id: true, name: true, code: true } },
      owner: { select: { id: true, name: true, email: true, usn: true } },
      event: { select: { id: true, title: true } },
    },
  });
  res.json({
    stalls: rows.map((s) => ({
      ...s,
      clubName: s.club?.name ?? null,
      ownerName: s.owner.name,
      ownerEmail: s.owner.email,
      eventTitle: s.event?.title ?? null,
    })),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
};

export const decideStall: RequestHandler = async (req, res) => {
  const body = z
    .object({
      decision: z.enum(["APPROVED", "REJECTED"]),
      reason: z.string().trim().max(400).optional(),
    })
    .parse(req.body);

  if (body.decision === "REJECTED" && (!body.reason || body.reason.length < 3)) {
    throw new HttpError(400, "A rejection reason is required");
  }

  const stall = await prisma.stall.findUnique({ where: { id: req.params.id as string } });
  if (!stall) throw new HttpError(404, "Stall not found");

  const updated = await prisma.$transaction(async (tx) => {
    const u = await tx.stall.update({
      where: { id: stall.id, status: "PENDING" },
      data: {
        status: body.decision,
        rejectionReason: body.decision === "REJECTED" ? body.reason! : null,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: req.user!.id,
        action: body.decision === "APPROVED" ? "STALL_APPROVED" : "STALL_REJECTED",
        targetType: "STALL",
        targetId: stall.id,
        reason: body.reason ?? null,
        metadata: { name: stall.name, zone: stall.zone },
      },
    });

    await tx.reminder.create({
      data: {
        userId: stall.ownerId,
        title:
          body.decision === "APPROVED"
            ? `Stall Approved: ${stall.name}`
            : `Stall Application Rejected: ${stall.name}`,
        category: body.decision === "APPROVED" ? "event" : "urgent",
        timeNotice: body.decision === "APPROVED" ? "Live on Fest Stalls" : "Action required",
        eventDate: body.reason ?? stall.timings,
        venue: `${stall.zone} (${stall.exactSpot})`,
      },
    });

    return u;
  });

  res.json({ stall: updated });
};

export const listStudents: RequestHandler = async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const branch = typeof req.query.branch === "string" && req.query.branch !== "ALL" ? req.query.branch : undefined;
  const where: Prisma.UserWhereInput = { role: { in: ["STUDENT", "COORDINATOR"] } };
  if (branch) where.branch = { equals: branch, mode: "insensitive" };
  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
      { usn: { contains: q, mode: "insensitive" } },
    ];
  }

  const users = await prisma.user.findMany({
    where,
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      email: true,
      usn: true,
      branch: true,
      semester: true,
      gradYear: true,
      role: true,
      coordinatorClubId: true,
      coordinatorOf: { select: { id: true, name: true, code: true } },
      targetPoints: true, activities: { where: { status: "verified" }, select: { points: true } },
    },
  });

  res.json({
    students: users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      usn: u.usn,
      branch: u.branch,
      semester: u.semester,
      gradYear: u.gradYear,
      role: u.role,
      coordinatorClubId: u.coordinatorClubId,
      coordinatorClub: u.coordinatorOf,
      targetPoints: u.targetPoints,
      activityPoints: u.activities.reduce((sum, a) => sum + a.points, 0),
    })),
  });
};

export const listCoordinators: RequestHandler = async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const where: Prisma.UserWhereInput = { role: { in: ["STUDENT", "COORDINATOR"] } };
  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
      { usn: { contains: q, mode: "insensitive" } },
    ];
  }

  const [candidates, clubs] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: [{ role: "desc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        email: true,
        usn: true,
        branch: true,
        semester: true,
        gradYear: true,
        role: true,
        coordinatorClubId: true,
        coordinatorOf: { select: { id: true, name: true, code: true } },
      },
    }),
    prisma.club.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, code: true, category: true },
    }),
  ]);

  res.json({ candidates, clubs });
};

export const assignCoordinator: RequestHandler = async (req, res) => {
  const body = z
    .object({
      role: z.enum(["STUDENT", "COORDINATOR"]),
      clubId: z.string().nullable().optional(),
    })
    .parse(req.body);

  const target = await prisma.user.findUnique({ where: { id: req.params.userId as string } });
  if (!target) throw new HttpError(404, "User not found");
  if (target.role === "PROCTOR") throw new HttpError(400, "Cannot modify a proctor's role");

  let clubName: string | null = null;
  if (body.role === "COORDINATOR") {
    if (!body.clubId) throw new HttpError(400, "Please select a club for this coordinator");
    const club = await prisma.club.findUnique({ where: { id: body.clubId } });
    if (!club) throw new HttpError(400, "Unknown clubId");
    clubName = club.name;
  }

  const updated = await prisma.$transaction(async (tx) => {
    const u = await tx.user.update({
      where: { id: target.id },
      data: {
        role: body.role,
        coordinatorClubId: body.role === "COORDINATOR" ? body.clubId! : null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        usn: true,
        branch: true,
        semester: true,
        gradYear: true,
        role: true,
        coordinatorClubId: true,
        coordinatorOf: { select: { id: true, name: true, code: true } },
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: req.user!.id,
        action: body.role === "COORDINATOR" ? "COORDINATOR_ASSIGNED" : "COORDINATOR_REMOVED",
        targetType: "USER",
        targetId: target.id,
        reason: clubName ? `Assigned as coordinator for ${clubName}` : "Reverted to student role",
        metadata: { userName: target.name, email: target.email, clubId: body.clubId ?? null },
      },
    });

    return u;
  });

  res.json({ user: updated });
};

export const updateStudentProfile: RequestHandler = async (req, res) => {
  const body = z
    .object({
      name: z.string().trim().min(2).max(80),
      usn: z
        .string()
        .trim()
        .toUpperCase()
        .max(20)
        .nullable()
        .transform((v) => (v && v.length > 0 ? v : null)),
      branch: z
        .string()
        .trim()
        .toUpperCase()
        .max(30)
        .nullable()
        .transform((v) => (v && v.length > 0 ? v : null)),
      semester: z.number().int().min(1).max(8).nullable(),
      gradYear: z.number().int().min(2020).max(2040).nullable(),
    })
    .partial()
    .parse(req.body);

  const target = await prisma.user.findUnique({ where: { id: req.params.userId as string } });
  if (!target) throw new HttpError(404, "Student not found");
  if (target.role === "PROCTOR") throw new HttpError(400, "Cannot modify a proctor profile here");

  const effectiveUsn = body.usn !== undefined ? body.usn : target.usn;
  const effectiveBranch = body.branch !== undefined ? body.branch : target.branch;
  const validationErr = validateUsnBranchMatch(effectiveUsn, effectiveBranch);
  if (validationErr) throw new HttpError(400, validationErr);

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const u = await tx.user.update({
        where: { id: target.id },
        data: body,
        select: {
          id: true,
          name: true,
          email: true,
          usn: true,
          branch: true,
          semester: true,
          gradYear: true,
          role: true,
          coordinatorClubId: true,
          coordinatorOf: { select: { id: true, name: true, code: true } },
          targetPoints: true, activities: { where: { status: "verified" }, select: { points: true } },
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: req.user!.id,
          action: "STUDENT_PROFILE_CORRECTED",
          targetType: "USER",
          targetId: target.id,
          reason: "Proctor updated student identity/academic record",
          metadata: {
            previous: { name: target.name, usn: target.usn, branch: target.branch },
            updated: { name: u.name, usn: u.usn, branch: u.branch },
          },
        },
      });

      return u;
    });

    res.json({
      student: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        usn: updated.usn,
        branch: updated.branch,
        semester: updated.semester,
        gradYear: updated.gradYear,
        role: updated.role,
        coordinatorClubId: updated.coordinatorClubId,
        coordinatorClub: updated.coordinatorOf,
        targetPoints: updated.targetPoints,
        activityPoints: updated.activities.reduce((sum, a) => sum + a.points, 0),
      },
    });
  } catch (e) {
    if (e instanceof Error && "code" in e && e.code === "P2002") throw new HttpError(409, "That USN is already taken by another student");
    throw e;
  }
};

export const listAuditLogs: RequestHandler = async (req, res) => {
  const { page, limit } = pageQuery.parse(req.query);
  const total = await prisma.auditLog.count();
  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    skip: (page - 1) * limit,
    include: { actor: { select: { id: true, name: true, email: true } } },
  });
  res.json({
    logs,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
};
