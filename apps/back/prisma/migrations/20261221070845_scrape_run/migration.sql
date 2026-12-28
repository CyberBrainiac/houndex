-- CreateEnum
CREATE TYPE "RunKind" AS ENUM ('cycle', 'query');

-- CreateEnum
CREATE TYPE "RunStatus" AS ENUM ('running', 'done', 'failed', 'blocked', 'interrupted');

-- CreateEnum
CREATE TYPE "RunQueryStatus" AS ENUM ('done', 'failed');

-- CreateTable
CREATE TABLE "scrape_cycle" (
    "id" SERIAL NOT NULL,
    "slot" TIMESTAMPTZ NOT NULL,
    "started_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deadline_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "scrape_cycle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scrape_run" (
    "id" SERIAL NOT NULL,
    "site" "Site" NOT NULL,
    "kind" "RunKind" NOT NULL,
    "cycle_id" INTEGER,
    "job_id" UUID NOT NULL,
    "status" "RunStatus" NOT NULL DEFAULT 'running',
    "queries_total" INTEGER NOT NULL DEFAULT 0,
    "queries_done" INTEGER NOT NULL DEFAULT 0,
    "current_query_id" INTEGER,
    "pages" INTEGER NOT NULL DEFAULT 0,
    "requests" INTEGER NOT NULL DEFAULT 0,
    "found" INTEGER NOT NULL DEFAULT 0,
    "new_count" INTEGER NOT NULL DEFAULT 0,
    "started_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "heartbeat_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMPTZ,
    "error_kind" VARCHAR(40),
    "error_message" VARCHAR(200),

    CONSTRAINT "scrape_run_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scrape_run_query" (
    "id" SERIAL NOT NULL,
    "run_id" INTEGER NOT NULL,
    "site_query_id" INTEGER NOT NULL,
    "status" "RunQueryStatus" NOT NULL,
    "pages" INTEGER NOT NULL DEFAULT 0,
    "requests" INTEGER NOT NULL DEFAULT 0,
    "found" INTEGER NOT NULL DEFAULT 0,
    "new_count" INTEGER NOT NULL DEFAULT 0,
    "started_at" TIMESTAMPTZ NOT NULL,
    "finished_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "scrape_run_query_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "scrape_cycle_slot_key" ON "scrape_cycle"("slot");

-- CreateIndex
CREATE INDEX "scrape_run_site_started_at_idx" ON "scrape_run"("site", "started_at" DESC);

-- CreateIndex
CREATE INDEX "scrape_run_cycle_id_site_idx" ON "scrape_run"("cycle_id", "site");

-- CreateIndex
CREATE UNIQUE INDEX "scrape_run_query_run_id_site_query_id_key" ON "scrape_run_query"("run_id", "site_query_id");

-- AddForeignKey
ALTER TABLE "scrape_run" ADD CONSTRAINT "scrape_run_cycle_id_fkey" FOREIGN KEY ("cycle_id") REFERENCES "scrape_cycle"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scrape_run" ADD CONSTRAINT "scrape_run_current_query_id_fkey" FOREIGN KEY ("current_query_id") REFERENCES "site_query"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scrape_run_query" ADD CONSTRAINT "scrape_run_query_run_id_fkey" FOREIGN KEY ("run_id") REFERENCES "scrape_run"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scrape_run_query" ADD CONSTRAINT "scrape_run_query_site_query_id_fkey" FOREIGN KEY ("site_query_id") REFERENCES "site_query"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
