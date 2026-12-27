ALTER TABLE "Assignment" ADD COLUMN "sessionSeenAt" TIMESTAMP(3);
ALTER TABLE "Attempt" ADD COLUMN "feedback" TEXT,
ADD COLUMN "understood" BOOLEAN,
ADD COLUMN "weakness" TEXT;

-- Eski yozuvlar: birorta ham o'tgan urinishi yo'q topshiriq "bajarildi" emas.
UPDATE "Assignment" a SET "status" = 'TODO', "startedAt" = NULL
WHERE a."status" = 'DONE'
  AND NOT EXISTS (SELECT 1 FROM "Attempt" t WHERE t."assignmentId" = a."id" AND t."passed");
