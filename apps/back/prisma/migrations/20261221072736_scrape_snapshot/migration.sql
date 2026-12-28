-- CreateTable
CREATE TABLE "scrape_snapshot" (
    "id" SERIAL NOT NULL,
    "run_id" INTEGER,
    "cycle_id" INTEGER,
    "site" "Site" NOT NULL,
    "url" VARCHAR(2000) NOT NULL,
    "status" INTEGER NOT NULL,
    "headers" JSONB NOT NULL,
    "body" BYTEA NOT NULL,
    "error_kind" VARCHAR(40) NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "scrape_snapshot_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
-- One snapshot for each cycle, site and kind; for a run with no cycle, one for each run and kind
-- (openspec change 261217-1330, SE7). Prisma does not write a partial index: added by hand.
CREATE UNIQUE INDEX "scrape_snapshot_cycle_site_kind_key" ON "scrape_snapshot"("cycle_id", "site", "error_kind") WHERE "cycle_id" IS NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "scrape_snapshot_run_kind_key" ON "scrape_snapshot"("run_id", "error_kind") WHERE "cycle_id" IS NULL;

-- CreateIndex
CREATE INDEX "scrape_snapshot_created_at_idx" ON "scrape_snapshot"("created_at");

-- AddForeignKey
ALTER TABLE "scrape_snapshot" ADD CONSTRAINT "scrape_snapshot_run_id_fkey" FOREIGN KEY ("run_id") REFERENCES "scrape_run"("id") ON DELETE SET NULL ON UPDATE CASCADE;
