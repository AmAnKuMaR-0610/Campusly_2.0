import { prisma } from "../config/db";

export const REQUIRED_POINTS = 100;

export async function verifiedPoints(userId: string) {
  const r = await prisma.activity.aggregate({
    where: { userId, status: "verified" },
    _sum: { points: true },
  });
  return r._sum.points ?? 0;
}

export function userInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ST";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export async function publicUser(u: {
  id: string;
  name: string;
  email: string;
  usn: string | null;
  branch: string | null;
  semester: number | null;
  gradYear: number | null;
  role: string;
  campus?: string;
  targetPoints?: number;
  themePreference?: string;
  coordinatorClubId?: string | null;
  emailReminders: boolean;
  clashWarnings: boolean;
}) {
  const coordinatorClub = u.coordinatorClubId
    ? await prisma.club.findUnique({
        where: { id: u.coordinatorClubId },
        select: { id: true, name: true, code: true, themeKey: true, accentColor: true, bgStyle: true },
      })
    : null;

  const [verAgg, penAgg] = await Promise.all([
    prisma.activity.aggregate({ where: { userId: u.id, status: "verified" }, _sum: { points: true } }),
    prisma.activity.aggregate({ where: { userId: u.id, status: "pending" }, _sum: { points: true } }),
  ]);
  const vPts = verAgg._sum.points ?? 0;
  const pPts = penAgg._sum.points ?? 0;

  const target = u.targetPoints ?? REQUIRED_POINTS;
  return {
    id: u.id,
    name: u.name,
    initials: userInitials(u.name),
    email: u.email,
    usn: u.usn,
    branch: u.branch,
    semester: u.semester,
    gradYear: u.gradYear,
    role: u.role,
    campus: u.campus ?? "BMSCE",
    targetPoints: target,
    themePreference: u.themePreference ?? "light",
    coordinatorClubId: u.coordinatorClubId ?? null,
    coordinatorClub,
    emailReminders: u.emailReminders,
    clashWarnings: u.clashWarnings,
    verifiedPoints: vPts,
    pendingPoints: pPts,
    points: vPts + pPts,
    requiredPoints: target,
  };
}
