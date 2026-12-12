-- AlterTable
ALTER TABLE "Club" ADD COLUMN     "isRecruiting" BOOLEAN NOT NULL DEFAULT true;


UPDATE "Club" SET "isRecruiting" = ("recruitmentStatus" <> 'closed');
