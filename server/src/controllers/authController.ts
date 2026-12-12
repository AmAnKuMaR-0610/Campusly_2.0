import { RequestHandler } from "express";
import bcrypt from "bcrypt";
import { z } from "zod";
import { prisma } from "../config/db";
import { HttpError } from "../utils/httpError";
import { signToken } from "../utils/token";
import { publicUser } from "../services/userService";
import { ALLOWED_BRANCHES, validateUsnBranchMatch } from "../utils/profileValidation";

const DOMAIN = "@bmsce.ac.in";
const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email"))
  .refine((e) => e.endsWith(DOMAIN), `Please use your official college email (${DOMAIN})`);

const branchSchema = z
  .string()
  .trim()
  .toUpperCase()
  .refine(
    (b) => (ALLOWED_BRANCHES as readonly string[]).includes(b),
    `Branch must be one of: ${ALLOWED_BRANCHES.join(", ")}`
  );

const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
    email,
    password: z.string().min(8, "Password must be at least 8 characters").max(72),
    usn: z.string().trim().toUpperCase().max(20).optional().transform((v) => (v && v.length > 0 ? v : undefined)),
    branch: branchSchema.optional(),
    semester: z.number().int().min(1).max(8).optional(),
    gradYear: z.number().int().min(2020).max(2040).optional(),
  })
  .superRefine((data, ctx) => {
    const err = validateUsnBranchMatch(data.usn, data.branch);
    if (err) {
      ctx.addIssue({ code: "custom", path: ["usn"], message: err });
    }
  });

const DUMMY_HASH = "$2b$10$CwTycUXWue0Thq9StjUM0uJ8.4kXn0v7Yk1S1k0o3m6vWm9f3s2eK";

export const register: RequestHandler = async (req, res) => {
  const body = registerSchema.parse(req.body);
  if (body.usn) {
    const usnTaken = await prisma.user.findUnique({ where: { usn: body.usn } });
    if (usnTaken) throw new HttpError(409, "That USN is already taken by another account");
  }
  const emailTaken = await prisma.user.findUnique({ where: { email: body.email } });
  if (emailTaken) throw new HttpError(409, "An account with this email already exists");

  try {
    const user = await prisma.user.create({
      data: { ...body, password: await bcrypt.hash(body.password, 10) }, // role is always STUDENT here
    });
    res.status(201).json({ token: signToken({ id: user.id, role: user.role }), user: await publicUser(user) });
  } catch (e) {
    if (e instanceof Error && "code" in e && e.code === "P2002") throw new HttpError(409, "An account with this email or USN already exists");
    throw e;
  }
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
  const body = z
    .object({
      name: z.string().trim().min(2).max(80),
      usn: z.string().trim().toUpperCase().max(20).nullable().transform((v) => (v && v.length > 0 ? v : null)),
      branch: z.string().trim().toUpperCase().max(30).nullable().transform((v) => (v && v.length > 0 ? v : null)),
      semester: z.number().int().min(1).max(8).nullable(),
      gradYear: z.number().int().min(2020).max(2040).nullable(),
      campus: z.string().trim().min(2).max(40),
      themePreference: z.enum(["light", "dark"]),
      emailReminders: z.boolean(),
      clashWarnings: z.boolean(),
    })
    .partial()
    .parse(req.body);

  const current = await prisma.user.findUnique({ where: { id: req.user!.id } });
  if (!current) throw new HttpError(401, "Account no longer exists");

  // Lock name, usn, and branch once set (only a proctor may modify them)
  if (current.name && body.name !== undefined && body.name !== current.name) {
    throw new HttpError(403, "Name is locked once set. Contact your proctor to correct it.");
  }
  if (current.usn && body.usn !== undefined && body.usn !== current.usn) {
    throw new HttpError(403, "USN is locked once set. Contact your proctor to correct it.");
  }
  if (current.branch && body.branch !== undefined && (body.branch ?? "").toUpperCase() !== current.branch.toUpperCase()) {
    throw new HttpError(403, "Branch is locked once set. Contact your proctor to correct it.");
  }

  const nextData: Record<string, unknown> = { ...body };
  delete nextData.name;
  if (current.usn) delete nextData.usn;
  if (current.branch) delete nextData.branch;

  const effectiveUsn = current.usn ?? (nextData.usn as string | null | undefined) ?? null;
  const effectiveBranch = current.branch ?? (nextData.branch as string | null | undefined) ?? null;

  if (!current.usn && nextData.usn !== undefined && nextData.usn !== null) {
    const err = validateUsnBranchMatch(effectiveUsn, effectiveBranch);
    if (err) throw new HttpError(400, err);
  } else if (!current.branch && nextData.branch !== undefined && nextData.branch !== null) {
    const err = validateUsnBranchMatch(effectiveUsn, effectiveBranch);
    if (err) throw new HttpError(400, err);
  }

  try {
    const user = await prisma.user.update({ where: { id: req.user!.id }, data: nextData });
    res.json({ user: await publicUser(user) });
  } catch (e) {
    if (e instanceof Error && "code" in e && e.code === "P2002") throw new HttpError(409, "That USN is already taken by another account");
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
