import { RequestHandler } from "express";
import { verifyToken } from "../utils/token";
import { HttpError } from "../utils/httpError";

const read = (header?: string) => (header?.startsWith("Bearer ") ? header.slice(7) : null);

/** Requires a valid JWT */
export const requireAuth: RequestHandler = (req, _res, next) => {
  const token = read(req.headers.authorization);
  if (!token) throw new HttpError(401, "Authentication required");
  try {
    const p = verifyToken(token);
    req.user = { id: p.id, role: p.role as any };
    next();
  } catch {
    throw new HttpError(401, "Invalid or expired token");
  }
};

/** Attaches req.user if a valid token is present, but never blocks (for public feeds that show isRegistered) */
export const optionalAuth: RequestHandler = (req, _res, next) => {
  const token = read(req.headers.authorization);
  if (token) {
    try {
      const p = verifyToken(token);
      req.user = { id: p.id, role: p.role as any };
    } catch { /* ignore */ }
  }
  next();
};

export const requireRole = (...roles: Array<"STUDENT" | "COORDINATOR" | "PROCTOR">): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) throw new HttpError(401, "Authentication required");
    if (!roles.includes(req.user.role)) throw new HttpError(403, "You do not have permission to do this");
    next();
  };
