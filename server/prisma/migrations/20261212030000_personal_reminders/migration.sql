ALTER TABLE "Reminder" ADD COLUMN "registrationId" TEXT;
CREATE UNIQUE INDEX "Reminder_registrationId_key" ON "Reminder"("registrationId");
ALTER TABLE "Reminder" ADD CONSTRAINT "Reminder_registrationId_fkey"
  FOREIGN KEY ("registrationId") REFERENCES "Registration"("id") ON DELETE CASCADE ON UPDATE CASCADE;
