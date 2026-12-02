-- CreateEnum
CREATE TYPE "EventStatus" AS ENUM ('DRAFT', 'PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "StallCategory" AS ENUM ('food', 'posters', 'accessories', 'fragrance', 'other');

-- CreateEnum
CREATE TYPE "StallStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterEnum (data-safe mapping ORGANIZER -> COORDINATOR, ADMIN -> PROCTOR)
BEGIN;
CREATE TYPE "Role_new" AS ENUM ('STUDENT', 'COORDINATOR', 'PROCTOR');
ALTER TABLE "public"."User" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "User" ALTER COLUMN "role" TYPE "Role_new" USING (
  CASE "role"::text
    WHEN 'ORGANIZER' THEN 'COORDINATOR'
    WHEN 'ADMIN' THEN 'PROCTOR'
    ELSE "role"::text
  END::"Role_new"
);
ALTER TYPE "Role" RENAME TO "Role_old";
ALTER TYPE "Role_new" RENAME TO "Role";
DROP TYPE "public"."Role_old";
ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'STUDENT';
COMMIT;

-- AlterTable
ALTER TABLE "Activity" ADD COLUMN     "proofMime" TEXT,
ADD COLUMN     "proofUrl" TEXT,
ADD COLUMN     "rejectionReason" TEXT;

-- AlterTable
ALTER TABLE "Club" ADD COLUMN     "about" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "accentColor" TEXT NOT NULL DEFAULT '#4F46E5',
ADD COLUMN     "bgStyle" TEXT NOT NULL DEFAULT 'from-slate-900 via-indigo-950 to-slate-900',
ADD COLUMN     "established" INTEGER,
ADD COLUMN     "facultyAdvisor" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "flagshipFests" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "leadCoordinator" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "memberCount" INTEGER NOT NULL DEFAULT 40,
ADD COLUMN     "openRoles" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "socialLinks" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "themeKey" TEXT NOT NULL DEFAULT 'default';

-- AlterTable
ALTER TABLE "Event" ADD COLUMN     "approvedPoints" INTEGER,
ADD COLUMN     "posterUrl" TEXT,
ADD COLUMN     "proposedPoints" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "rejectionReason" TEXT,
ADD COLUMN     "status" "EventStatus" NOT NULL DEFAULT 'DRAFT';

-- Preserve existing events as APPROVED
UPDATE "Event" SET "status" = 'APPROVED', "proposedPoints" = "points", "approvedPoints" = "points";

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "coordinatorClubId" TEXT;

-- CreateTable
CREATE TABLE "Stall" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" "StallCategory" NOT NULL DEFAULT 'food',
    "zone" TEXT NOT NULL,
    "exactSpot" TEXT NOT NULL,
    "priceRange" TEXT NOT NULL,
    "highlights" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "timings" TEXT NOT NULL DEFAULT '10:00 AM - 06:00 PM',
    "status" "StallStatus" NOT NULL DEFAULT 'PENDING',
    "rejectionReason" TEXT,
    "imageUrl" TEXT,
    "clubId" TEXT,
    "ownerId" TEXT NOT NULL,
    "eventId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Stall_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "oldPoints" INTEGER,
    "newPoints" INTEGER,
    "reason" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Stall_status_idx" ON "Stall"("status");

-- CreateIndex
CREATE INDEX "Stall_eventId_idx" ON "Stall"("eventId");

-- CreateIndex
CREATE INDEX "AuditLog_targetType_targetId_idx" ON "AuditLog"("targetType", "targetId");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- CreateIndex
CREATE INDEX "Activity_status_idx" ON "Activity"("status");

-- CreateIndex
CREATE INDEX "Event_status_idx" ON "Event"("status");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "User"("role");

-- CreateIndex
CREATE INDEX "User_coordinatorClubId_idx" ON "User"("coordinatorClubId");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_coordinatorClubId_fkey" FOREIGN KEY ("coordinatorClubId") REFERENCES "Club"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Stall" ADD CONSTRAINT "Stall_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Stall" ADD CONSTRAINT "Stall_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Stall" ADD CONSTRAINT "Stall_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
