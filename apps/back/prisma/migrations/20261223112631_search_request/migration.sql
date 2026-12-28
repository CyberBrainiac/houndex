-- CreateTable
-- Prisma writes a list column with no NOT NULL: added by hand (openspec change 261223-0914).
CREATE TABLE "search_request" (
    "id" SERIAL NOT NULL,
    "user_id" UUID NOT NULL,
    "keywords" VARCHAR(60)[] NOT NULL,
    "exclude_words" VARCHAR(60)[] NOT NULL DEFAULT ARRAY[]::VARCHAR(60)[],
    "min_salary_usd" INTEGER,
    "site_filters" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "search_request_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "search_request_site_query" (
    "id" SERIAL NOT NULL,
    "search_request_id" INTEGER NOT NULL,
    "site_query_id" INTEGER NOT NULL,
    "site_params" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ended_at" TIMESTAMPTZ,

    CONSTRAINT "search_request_site_query_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "search_request_user_id_idx" ON "search_request"("user_id");

-- CreateIndex
CREATE INDEX "search_request_site_query_search_request_id_idx" ON "search_request_site_query"("search_request_id");

-- CreateIndex
CREATE INDEX "search_request_site_query_site_query_id_idx" ON "search_request_site_query"("site_query_id");

-- One active link for each pair, and any number of ended links. Prisma cannot write a partial
-- index: added by hand (openspec change 261223-0914, SA6).
CREATE UNIQUE INDEX "search_request_site_query_active_key" ON "search_request_site_query"("search_request_id", "site_query_id") WHERE "ended_at" IS NULL;

-- AddForeignKey
ALTER TABLE "search_request" ADD CONSTRAINT "search_request_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "app_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "search_request_site_query" ADD CONSTRAINT "search_request_site_query_search_request_id_fkey" FOREIGN KEY ("search_request_id") REFERENCES "search_request"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "search_request_site_query" ADD CONSTRAINT "search_request_site_query_site_query_id_fkey" FOREIGN KEY ("site_query_id") REFERENCES "site_query"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
