-- CreateTable
CREATE TABLE "HintUsage" (
    "date" DATE NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "HintUsage_pkey" PRIMARY KEY ("date")
);
