-- CreateEnum
CREATE TYPE "Site" AS ENUM ('djinni', 'dou', 'happymonday');

-- CreateTable
CREATE TABLE "site_query" (
    "id" SERIAL NOT NULL,
    "site" "Site" NOT NULL,
    "keyword" VARCHAR(60) NOT NULL,
    "filters" JSONB NOT NULL DEFAULT '[]',
    "hash" CHAR(64) NOT NULL,
    "pinned" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_scraped_at" TIMESTAMPTZ,

    CONSTRAINT "site_query_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "site_query_hash_key" ON "site_query"("hash");

-- CreateIndex
CREATE INDEX "site_query_site_id_idx" ON "site_query"("site", "id");
