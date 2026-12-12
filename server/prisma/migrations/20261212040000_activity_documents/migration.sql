-- The original records only have an activity date. Preserve unknown submission times.
ALTER TABLE "Activity" ADD COLUMN "submittedAt" TIMESTAMP(3);
ALTER TABLE "Activity" ALTER COLUMN "submittedAt" SET DEFAULT CURRENT_TIMESTAMP;

CREATE TABLE "IssuedCertificate" (
    "activityId" TEXT PRIMARY KEY,
    "pdf" BYTEA NOT NULL,
    CONSTRAINT "IssuedCertificate_activityId_fkey" FOREIGN KEY ("activityId")
      REFERENCES "Activity"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
