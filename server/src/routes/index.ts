import { prisma } from "../config/db";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { optionalAuth, requireAuth, requireRole } from "../middleware/auth";
import { uploadCertificateMiddleware, uploadPosterMiddleware } from "../middleware/upload";
import * as auth from "../controllers/authController";
import * as ev from "../controllers/eventController";
import * as club from "../controllers/clubController";
import * as cal from "../controllers/calendarController";
import * as act from "../controllers/activityController";
import * as rem from "../controllers/reminderController";
import * as squad from "../controllers/squadController";
import * as stall from "../controllers/stallController";
import * as proctor from "../controllers/proctorController";
import * as searchCtrl from "../controllers/searchController";

const r = Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });

r.get("/health", (_req, res) => res.json({ status: "ok" }));
r.get("/search", optionalAuth, searchCtrl.unifiedSearch);

r.get("/ready", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ready" });
  } catch {
    res.status(503).json({ status: "database unavailable" });
  }
});

// Auth
r.post("/auth/register", authLimiter, auth.register);
r.post("/auth/login", authLimiter, auth.login);
r.get("/auth/me", requireAuth, auth.me);
r.patch("/auth/me", requireAuth, auth.updateMe);
r.post("/auth/change-password", requireAuth, auth.changePassword);

// Events (public feed returns only APPROVED events)
const coordinator = requireRole("COORDINATOR", "PROCTOR");
r.get("/events", optionalAuth, ev.list);
r.get("/events/mine", requireAuth, coordinator, ev.mine);
r.get("/events/:id", optionalAuth, ev.get);
r.post("/events", requireAuth, coordinator, ev.create);
r.put("/events/:id", requireAuth, coordinator, ev.update);
r.post("/events/:id/submit", requireAuth, coordinator, ev.submit);
r.post("/events/:id/poster", requireAuth, coordinator, uploadPosterMiddleware, ev.uploadPoster);
r.delete("/events/:id", requireAuth, coordinator, ev.remove);
r.get("/events/:id/registrations", requireAuth, coordinator, ev.registrations);
r.post("/events/:id/complete", requireAuth, coordinator, ev.complete);
r.post("/events/:id/register", requireAuth, ev.register);
r.delete("/events/:id/register", requireAuth, ev.unregister);
r.put("/events/:id/bookmark", requireAuth, ev.bookmark);
r.post("/events/:id/bookmark", requireAuth, ev.toggleBookmark);
r.delete("/events/:id/bookmark", requireAuth, ev.unbookmark);

// Clubs
r.get("/clubs", club.list);
r.get("/clubs/:id", club.get);
r.post("/clubs", requireAuth, requireRole("PROCTOR"), club.create);
r.put("/clubs/:id", requireAuth, requireRole("PROCTOR"), club.update);
r.patch("/clubs/:id/recruitment", requireAuth, requireRole("COORDINATOR"), club.setRecruitment);

// Calendar
r.get("/calendar", requireAuth, cal.mine);
r.get("/calendar/my", requireAuth, cal.mine);
r.post("/calendar/resolve-clash", requireAuth, cal.resolveClash);
r.post("/calendar/:id/reminder", requireAuth, cal.toggleReminder);
r.get("/calendar/export.ics", requireAuth, cal.exportIcs);

// Portfolio / activity points
r.get("/portfolio", requireAuth, act.portfolio);
r.post("/portfolio/certificates", requireAuth, uploadCertificateMiddleware, act.submit);
r.post("/activities", requireAuth, uploadCertificateMiddleware, act.submit);
r.get("/activities/:id/proof", requireAuth, act.getProof);
r.delete("/activities/:id", requireAuth, act.remove);

// Stalls
r.get("/stalls", stall.list);
r.get("/stalls/mine", requireAuth, stall.mine);
r.get("/stalls/:id", stall.get);
r.post("/stalls", requireAuth, uploadPosterMiddleware, stall.create);
r.delete("/stalls/:id", requireAuth, stall.remove);

// Reminders
r.get("/reminders", requireAuth, rem.list);
r.post("/reminders/read-all", requireAuth, rem.markAllRead);
r.patch("/reminders/:id/toggle-read", requireAuth, rem.toggleRead);
r.delete("/reminders/:id", requireAuth, rem.remove);

// Find Teammate
r.get("/squads", squad.list);
r.post("/squads", requireAuth, squad.create);
r.patch("/squads/:id/close", requireAuth, squad.close);
r.delete("/squads/:id", requireAuth, squad.remove);

// Proctor Administration
const proctorOnly = requireRole("PROCTOR");
r.get("/proctor/events/pending", requireAuth, proctorOnly, proctor.pendingEvents);
r.patch("/proctor/events/:id/decision", requireAuth, proctorOnly, proctor.decideEvent);
r.get("/proctor/activities/pending", requireAuth, proctorOnly, proctor.pendingActivities);
r.patch("/proctor/activities/:id/status", requireAuth, proctorOnly, proctor.decideActivity);
r.get("/proctor/stalls/pending", requireAuth, proctorOnly, proctor.pendingStalls);
r.patch("/proctor/stalls/:id/decision", requireAuth, proctorOnly, proctor.decideStall);
r.get("/proctor/students", requireAuth, proctorOnly, proctor.listStudents);
r.get("/proctor/students/:userId/documents", requireAuth, proctorOnly, act.studentDocuments);
r.patch("/proctor/students/:userId", requireAuth, proctorOnly, proctor.updateStudentProfile);
r.get("/proctor/coordinators", requireAuth, proctorOnly, proctor.listCoordinators);
r.patch("/proctor/coordinators/:userId", requireAuth, proctorOnly, proctor.assignCoordinator);
r.get("/proctor/audit-logs", requireAuth, proctorOnly, proctor.listAuditLogs);

export default r;
