-- AlterTable
ALTER TABLE "Event" ADD COLUMN     "department" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "isLiveNow" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Registration" ADD COLUMN     "reminderEnabled" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Stall" ADD COLUMN     "festDateRange" TEXT NOT NULL DEFAULT '15 – 19 July',
ADD COLUMN     "festTitle" TEXT NOT NULL DEFAULT 'Protocol Week 2027',
ADD COLUMN     "queueStatus" TEXT NOT NULL DEFAULT 'open',
ADD COLUMN     "stallNumber" TEXT NOT NULL DEFAULT '01',
ADD COLUMN     "waitTimeMinutes" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "campus" TEXT NOT NULL DEFAULT 'BMSCE',
ADD COLUMN     "targetPoints" INTEGER NOT NULL DEFAULT 100,
ADD COLUMN     "themePreference" TEXT NOT NULL DEFAULT 'light';

