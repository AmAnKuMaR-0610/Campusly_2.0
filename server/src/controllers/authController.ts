import { RequestHandler } from "express";
import bcrypt from "bcrypt";
import { z } from "zod";
import { prisma } from "../config/db";
import { HttpError } from "../utils/httpError";
import { signToken } from "../utils/token";
import { publicUser } from "../services/userService";

const DOMAIN = "@bmsce.ac.in";
const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email"))
  .refine((e) => e.endsWith(DOMAIN), `Please use your official college email (${DOMAIN})`);

const optionalTrimmed = (max: number) =>
  z.string().trim().max(max).optional().transform((v) => (v && v.length > 0 ? v : undefined));

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email,
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
  usn: z.string().trim().toUpperCase().max(20).optional().transform((v) => (v && v.length > 0 ? v : undefined)),
  branch: optionalTrimmed(30),
  semester: z.number().int().min(1).max(8).optional(),
  gradYear: z.number().int().min(2020).max(2040).optional(),
});

const DUMMY_HASH = "$2b$10$CwTycUXWue0Thq9StjUM0uJ8.4kXn0v7Yk1S1k0o3m6vWm9f3s2eK";

export const register: RequestHandler = async (req, res) => {
  const body = registerSchema.parse(req.body);
  const taken = await prisma.user.findFirst({
    where: { OR: [{ email: body.email }, ...(body.usn ? [{ usn: body.usn }] : [])] },
  });
  if (taken) throw new HttpError(409, "An account with this email or USN already exists");
  const user = await prisma.user.create({
    data: { ...body, password: await bcrypt.hash(body.password, 10) }, // role is always STUDENT here
  });
  res.status(201).json({ token: signToken({ id: user.id, role: user.role }), user: await publicUser(user) });
};

export const login: RequestHandler = async (req, res) => {
  const body = z.object({ email, password: z.string().min(1) }).parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: body.email } });
  const ok = await bcrypt.compare(body.password, user?.password ?? DUMMY_HASH);
  if (!user || !ok) throw new HttpError(401, "Invalid email or password");
  res.json({ token: signToken({ id: user.id, role: user.role }), user: await publicUser(user) });
};

export const me: RequestHandler = async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  if (!user) throw new HttpError(401, "Account no longer exists");
  res.json({ user: await publicUser(user) });
};

export const updateMe: RequestHandler = async (req, res) => {
  const body = z.object({
    name: z.string().trim().min(2).max(80),
    usn: z.string().trim().toUpperCase().max(20).nullable().transform((v) => (v && v.length > 0 ? v : null)),
    branch: z.string().trim().max(30).nullable().transform((v) => (v && v.length > 0 ? v : null)),
    semester: z.number().int().min(1).max(8).nullable(),
    gradYear: z.number().int().min(2020).max(2040).nullable(),
    campus: z.string().trim().min(2).max(40),
    themePreference: z.enum(["light", "dark"]),
    emailReminders: z.boolean(),
    clashWarnings: z.boolean(),
  }).partial().parse(req.body);
  try {
    const user = await prisma.user.update({ where: { id: req.user!.id }, data: body });
    res.json({ user: await publicUser(user) });
  } catch (e: any) {
    if (e?.code === "P2002") throw new HttpError(409, "That USN is already in use");
    throw e;
  }
};

export const changePassword: RequestHandler = async (req, res) => {
  const body = z.object({ currentPassword: z.string(), newPassword: z.string().min(8).max(72) }).parse(req.body);
  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  if (!user || !(await bcrypt.compare(body.currentPassword, user.password)))
    throw new HttpError(400, "Current password is incorrect");
  await prisma.user.update({ where: { id: user.id }, data: { password: await bcrypt.hash(body.newPassword, 10) } });
  res.json({ message: "Password updated" });
};
