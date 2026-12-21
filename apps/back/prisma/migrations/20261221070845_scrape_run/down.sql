-- DropForeignKey
ALTER TABLE "scrape_run" DROP CONSTRAINT "scrape_run_cycle_id_fkey";

-- DropForeignKey
ALTER TABLE "scrape_run" DROP CONSTRAINT "scrape_run_current_query_id_fkey";

-- DropForeignKey
ALTER TABLE "scrape_run_query" DROP CONSTRAINT "scrape_run_query_run_id_fkey";

-- DropForeignKey
ALTER TABLE "scrape_run_query" DROP CONSTRAINT "scrape_run_query_site_query_id_fkey";

-- DropTable
DROP TABLE "scrape_cycle";

-- DropTable
DROP TABLE "scrape_run";

-- DropTable
DROP TABLE "scrape_run_query";

-- DropEnum
DROP TYPE "RunKind";

-- DropEnum
DROP TYPE "RunStatus";

-- DropEnum
DROP TYPE "RunQueryStatus";

DELETE FROM "_prisma_migrations" WHERE "migration_name" = '20261221070845_scrape_run';
