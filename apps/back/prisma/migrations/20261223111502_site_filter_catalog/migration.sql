-- CreateTable
CREATE TABLE "site_filter_catalog" (
    "id" SERIAL NOT NULL,
    "site" "Site" NOT NULL,
    "version" INTEGER NOT NULL,
    "filters" JSONB NOT NULL,
    "note" VARCHAR(200),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "site_filter_catalog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "site_filter_catalog_site_version_key" ON "site_filter_catalog"("site", "version");
