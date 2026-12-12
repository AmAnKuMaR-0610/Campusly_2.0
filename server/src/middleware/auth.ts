import { prisma } from "../config/db";
import { RequestHandler } from "express";
import { verifyToken } from "../utils/token";
import { HttpError } from "../utils/httpError";

const read = (header?: string) => (header?.startsWith("Bearer ") ? header.slice(7) : null);

async function currentUser(header?: string) {
  const token = read(header);
  if (!token) return null;
  let id: string;
  try {
    id = verifyToken(token).id;
  } catch {
    return null;
  }
  if (typeof id !== "string" || !id) return null;
  return prisma.user.findUnique({ where: { id }, select: { id: true, role: true } });
}

export const requireAuth: RequestHandler = async (req, _res, next) => {
  const user = await currentUser(req.headers.authorization);
  if (!user) throw new HttpError(401, "Please sign in again.");
  req.user = user;
  next();
};

export const optionalAuth: RequestHandler = async (req, _res, next) => {
  req.user = (await currentUser(req.headers.authorization)) ?? undefined;
  next();
};

export const requireRole = (...roles: Array<"STUDENT" | "COORDINATOR" | "PROCTOR">): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) throw new HttpError(401, "Authentication required");
    if (!roles.includes(req.user.role)) throw new HttpError(403, "You do not have permission to do this");
    next();
  };
