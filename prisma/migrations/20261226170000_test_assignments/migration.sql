ALTER TABLE "Assignment" ADD COLUMN "isTest" BOOLEAN NOT NULL DEFAULT false;
CREATE INDEX "Assignment_isTest_date_idx" ON "Assignment"("isTest", "date");
