-- Keep the first occurrence of each label, and re-number duplicates only.
CREATE SEQUENCE stall_number_seq;
SELECT setval('stall_number_seq', COALESCE(MAX("stallNumber"::bigint), 0) + 1, false)
FROM "Stall" WHERE "stallNumber" ~ '^[0-9]{1,18}$';
WITH ranked AS (
  SELECT id, row_number() OVER (PARTITION BY "stallNumber" ORDER BY "createdAt", id) AS n
  FROM "Stall"
)
UPDATE "Stall" SET "stallNumber" = nextval('stall_number_seq')::text
FROM ranked WHERE "Stall".id = ranked.id AND ranked.n > 1;
ALTER TABLE "Stall" ALTER COLUMN "stallNumber" SET DEFAULT nextval('stall_number_seq')::text;
ALTER SEQUENCE stall_number_seq OWNED BY "Stall"."stallNumber";
CREATE UNIQUE INDEX "Stall_stallNumber_key" ON "Stall"("stallNumber");
-- The previous migration backfilled isRecruiting for existing clubs.
ALTER TABLE "Club" DROP COLUMN "recruitmentStatus";
