ALTER TABLE "Assignment"
  ADD COLUMN "activeSeconds" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "sessionStartedAt" TIMESTAMP(3),
  ADD COLUMN "sessionHints" JSONB NOT NULL DEFAULT '[]';
DROP INDEX "Attempt_assignmentId_key";
CREATE INDEX "Attempt_assignmentId_submittedAt_idx" ON "Attempt"("assignmentId","submittedAt");
ALTER TABLE "Attempt" ADD COLUMN "hints" JSONB NOT NULL DEFAULT '[]';
