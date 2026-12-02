import { prisma } from "../config/db";

export const REQUIRED_POINTS = 100;

export async function verifiedPoints(userId: string) {
  const r = await prisma.activity.aggregate({
    where: { userId, status: "verified" },
    _sum: { points: true },
  });
  return r._sum.points ?? 0;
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

  return {
    id: u.id,
    name: u.name,
    email: u.email,
    usn: u.usn,
    branch: u.branch,
    semester: u.semester,
    gradYear: u.gradYear,
    role: u.role,
    coordinatorClubId: u.coordinatorClubId ?? null,
    coordinatorClub,
    emailReminders: u.emailReminders,
    clashWarnings: u.clashWarnings,
    points: await verifiedPoints(u.id),
    requiredPoints: REQUIRED_POINTS,
  };
}
