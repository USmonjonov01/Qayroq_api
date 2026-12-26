-- CreateEnum
CREATE TYPE "TaskType" AS ENUM ('ALGORITHM', 'OUTPUT', 'REACT', 'REVIEW');

-- CreateEnum
CREATE TYPE "TaskStatus" AS ENUM ('DRAFT', 'VERIFIED', 'REJECTED');

-- CreateEnum
CREATE TYPE "AssignmentStatus" AS ENUM ('TODO', 'DONE', 'MISSED');

-- CreateEnum
CREATE TYPE "AiPurpose" AS ENUM ('GENERATE', 'REVIEW', 'VERDICT');

-- CreateTable
CREATE TABLE "Task" (
    "id" TEXT NOT NULL,
    "type" "TaskType" NOT NULL,
    "level" INTEGER NOT NULL,
    "topic" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "starter" TEXT NOT NULL DEFAULT '',
    "minutes" INTEGER NOT NULL,
    "functionName" TEXT,
    "solution" TEXT NOT NULL,
    "rubric" TEXT[],
    "status" "TaskStatus" NOT NULL DEFAULT 'DRAFT',
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Task_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TestCase" (
    "id" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "input" JSONB NOT NULL,
    "expected" JSONB NOT NULL,
    "hidden" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "TestCase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Assignment" (
    "id" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "position" INTEGER NOT NULL,
    "status" "AssignmentStatus" NOT NULL DEFAULT 'TODO',
    "startedAt" TIMESTAMP(3),

    CONSTRAINT "Assignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Attempt" (
    "id" TEXT NOT NULL,
    "assignmentId" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "seconds" INTEGER NOT NULL,
    "leaves" INTEGER NOT NULL DEFAULT 0,
    "pastes" INTEGER NOT NULL DEFAULT 0,
    "passed" BOOLEAN NOT NULL,
    "testResults" JSONB NOT NULL,
    "review" TEXT,
    "question" TEXT,
    "explanation" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Attempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Skill" (
    "type" "TaskType" NOT NULL,
    "level" INTEGER NOT NULL,
    "percent" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Skill_pkey" PRIMARY KEY ("type")
);

-- CreateTable
CREATE TABLE "Verdict" (
    "date" DATE NOT NULL,
    "text" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Verdict_pkey" PRIMARY KEY ("date")
);

-- CreateTable
CREATE TABLE "Stamp" (
    "key" TEXT NOT NULL,
    "earnedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Stamp_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "AiCall" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "purpose" "AiPurpose" NOT NULL,
    "ok" BOOLEAN NOT NULL,
    "error" TEXT,
    "ms" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AiCall_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Task_status_type_level_idx" ON "Task"("status", "type", "level");

-- CreateIndex
CREATE INDEX "TestCase_taskId_idx" ON "TestCase"("taskId");

-- CreateIndex
CREATE UNIQUE INDEX "Assignment_taskId_key" ON "Assignment"("taskId");

-- CreateIndex
CREATE INDEX "Assignment_status_date_idx" ON "Assignment"("status", "date");

-- CreateIndex
CREATE UNIQUE INDEX "Assignment_date_position_key" ON "Assignment"("date", "position");

-- CreateIndex
CREATE UNIQUE INDEX "Attempt_assignmentId_key" ON "Attempt"("assignmentId");

-- CreateIndex
CREATE INDEX "AiCall_provider_createdAt_idx" ON "AiCall"("provider", "createdAt");

-- AddForeignKey
ALTER TABLE "TestCase" ADD CONSTRAINT "TestCase_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Assignment" ADD CONSTRAINT "Assignment_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attempt" ADD CONSTRAINT "Attempt_assignmentId_fkey" FOREIGN KEY ("assignmentId") REFERENCES "Assignment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
