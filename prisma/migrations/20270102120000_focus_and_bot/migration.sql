ALTER TABLE "Task" ADD COLUMN "focus" TEXT;

CREATE TABLE "BotQuestion" (
    "id" TEXT NOT NULL,
    "slot" TEXT,
    "track" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "code" TEXT NOT NULL DEFAULT '',
    "options" TEXT[],
    "answer" TEXT NOT NULL,
    "explanation" TEXT NOT NULL,
    "reply" TEXT,
    "correct" BOOLEAN,
    "askedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "answeredAt" TIMESTAMP(3),

    CONSTRAINT "BotQuestion_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "BotQuestion_slot_key" ON "BotQuestion"("slot");
CREATE INDEX "BotQuestion_askedAt_idx" ON "BotQuestion"("askedAt");
