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
  id: string; name: string; email: string; usn: string | null; branch: string | null; semester: number | null;
  gradYear: number | null; role: string; emailReminders: boolean; clashWarnings: boolean;
}) {
  return {
    id: u.id, name: u.name, email: u.email, usn: u.usn, branch: u.branch, semester: u.semester,
    gradYear: u.gradYear, role: u.role, emailReminders: u.emailReminders, clashWarnings: u.clashWarnings,
    points: await verifiedPoints(u.id), requiredPoints: REQUIRED_POINTS,
  };
}
