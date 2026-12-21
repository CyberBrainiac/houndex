-- CreateEnum
CREATE TYPE "PostingStatus" AS ENUM ('active', 'closed');

-- CreateTable
CREATE TABLE "vacancy" (
    "id" SERIAL NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_seen_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "vacancy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
-- Prisma writes a list column with no NOT NULL: added by hand (openspec change 261217-1337, design.md §2).
CREATE TABLE "vacancy_posting" (
    "id" SERIAL NOT NULL,
    "site" "Site" NOT NULL,
    "external_id" VARCHAR(100) NOT NULL,
    "vacancy_id" INTEGER NOT NULL,
    "url" VARCHAR(500) NOT NULL,
    "title" VARCHAR(300) NOT NULL,
    "company_name" VARCHAR(200),
    "salary_min" INTEGER,
    "salary_max" INTEGER,
    "salary_currency" CHAR(3),
    "salary_period" VARCHAR(10),
    "cities" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "categories" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "remote" BOOLEAN,
    "experience_years" SMALLINT,
    "english_level" VARCHAR(30),
    "description" TEXT NOT NULL,
    "hr_email" VARCHAR(254),
    "raw" JSONB NOT NULL,
    "content_hash" CHAR(64) NOT NULL,
    "published_at" TIMESTAMPTZ NOT NULL,
    "site_updated_at" TIMESTAMPTZ,
    "first_seen_at" TIMESTAMPTZ NOT NULL,
    "last_seen_at" TIMESTAMPTZ NOT NULL,
    "content_changed_at" TIMESTAMPTZ NOT NULL,
    "checked_at" TIMESTAMPTZ,
    "status" "PostingStatus" NOT NULL DEFAULT 'active',

    CONSTRAINT "vacancy_posting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "posting_match" (
    "site_query_id" INTEGER NOT NULL,
    "posting_id" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "posting_match_pkey" PRIMARY KEY ("site_query_id","posting_id")
);

-- CreateIndex
CREATE INDEX "vacancy_posting_vacancy_id_idx" ON "vacancy_posting"("vacancy_id");

-- CreateIndex
CREATE INDEX "vacancy_posting_site_status_idx" ON "vacancy_posting"("site", "status");

-- CreateIndex
CREATE UNIQUE INDEX "vacancy_posting_site_external_id_key" ON "vacancy_posting"("site", "external_id");

-- CreateIndex
CREATE INDEX "posting_match_posting_id_idx" ON "posting_match"("posting_id");

-- AddForeignKey
ALTER TABLE "vacancy_posting" ADD CONSTRAINT "vacancy_posting_vacancy_id_fkey" FOREIGN KEY ("vacancy_id") REFERENCES "vacancy"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "posting_match" ADD CONSTRAINT "posting_match_site_query_id_fkey" FOREIGN KEY ("site_query_id") REFERENCES "site_query"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "posting_match" ADD CONSTRAINT "posting_match_posting_id_fkey" FOREIGN KEY ("posting_id") REFERENCES "vacancy_posting"("id") ON DELETE CASCADE ON UPDATE CASCADE;
