import jwt from "jsonwebtoken";
import { env } from "../config/env";

export interface TokenPayload { id: string; role: import("../generated/prisma/enums").Role }

export const signToken = (p: TokenPayload) =>
  jwt.sign(p, env.JWT_SECRET, { expiresIn: "7d" });

export const verifyToken = (t: string) =>
  jwt.verify(t, env.JWT_SECRET) as TokenPayload & jwt.JwtPayload;
