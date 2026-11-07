import { Router } from "express";
import rateLimit from "express-rate-limit";
import { optionalAuth, requireAuth, requireRole } from "../middleware/auth";
import * as auth from "../controllers/authController";
import * as ev from "../controllers/eventController";
import * as club from "../controllers/clubController";
import * as cal from "../controllers/calendarController";
import * as act from "../controllers/activityController";
import * as rem from "../controllers/reminderController";
import * as squad from "../controllers/squadController";

const r = Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });

r.get("/health", (_req, res) => res.json({ status: "ok" }));

// Auth
r.post("/auth/register", authLimiter, auth.register);
r.post("/auth/login", authLimiter, auth.login);
r.get("/auth/me", requireAuth, auth.me);
r.patch("/auth/me", requireAuth, auth.updateMe);
r.post("/auth/change-password", requireAuth, auth.changePassword);

// Events (public feed; optionalAuth fills isRegistered / isBookmarked when logged in)
const organizer = requireRole("ORGANIZER", "ADMIN");
r.get("/events", optionalAuth, ev.list);
r.get("/events/:id", optionalAuth, ev.get);
r.post("/events", requireAuth, organizer, ev.create);
r.put("/events/:id", requireAuth, organizer, ev.update);
r.delete("/events/:id", requireAuth, organizer, ev.remove);
r.get("/events/:id/registrations", requireAuth, organizer, ev.registrations);
r.post("/events/:id/complete", requireAuth, organizer, ev.complete);
r.post("/events/:id/register", requireAuth, ev.register);
r.delete("/events/:id/register", requireAuth, ev.unregister);
r.put("/events/:id/bookmark", requireAuth, ev.bookmark);
r.delete("/events/:id/bookmark", requireAuth, ev.unbookmark);

// Clubs
r.get("/clubs", club.list);
r.get("/clubs/:id", club.get);
r.post("/clubs", requireAuth, requireRole("ADMIN"), club.create);
r.put("/clubs/:id", requireAuth, requireRole("ADMIN"), club.update);

// Calendar
r.get("/calendar/my", requireAuth, cal.mine);
r.get("/calendar/export.ics", requireAuth, cal.exportIcs);

// Portfolio / activity points
r.get("/portfolio", requireAuth, act.portfolio);
r.post("/activities", requireAuth, act.submit);
r.get("/activities/pending", requireAuth, requireRole("ADMIN"), act.pendingQueue);
r.patch("/activities/:id/status", requireAuth, requireRole("ADMIN"), act.setStatus);

// Reminders
r.get("/reminders", requireAuth, rem.list);
r.post("/reminders/read-all", requireAuth, rem.markAllRead);
r.patch("/reminders/:id/toggle-read", requireAuth, rem.toggleRead);
r.delete("/reminders/:id", requireAuth, rem.remove);

// Find Teammate
r.get("/squads", squad.list);
r.post("/squads", requireAuth, squad.create);
r.delete("/squads/:id", requireAuth, squad.remove);

export default r;
