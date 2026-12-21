-- CreateTable
CREATE TABLE "alert_event" (
    "id" SERIAL NOT NULL,
    "type" VARCHAR(50) NOT NULL,
    "level" VARCHAR(10) NOT NULL,
    "site" "Site",
    "cycle_id" INTEGER,
    "run_id" INTEGER,
    "dedup_key" VARCHAR(200) NOT NULL,
    "details" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sent_at" TIMESTAMPTZ,

    CONSTRAINT "alert_event_pkey" PRIMARY KEY ("id"),
    -- Prisma writes no check: added by hand (openspec change 261217-1355, design.md §2).
    CONSTRAINT "alert_event_level_check" CHECK ("level" IN ('critical', 'warning'))
);

-- CreateIndex
CREATE UNIQUE INDEX "alert_event_dedup_key_key" ON "alert_event"("dedup_key");

-- CreateIndex
-- The rows that the alert channel has not sent, oldest first (openspec change 261217-1355, AL4).
-- Prisma does not write a partial index: added by hand.
CREATE INDEX "alert_event_unsent_idx" ON "alert_event"("created_at") WHERE "sent_at" IS NULL;
