-- DropForeignKey
ALTER TABLE "search_request" DROP CONSTRAINT "search_request_user_id_fkey";

-- DropForeignKey
ALTER TABLE "search_request_site_query" DROP CONSTRAINT "search_request_site_query_search_request_id_fkey";

-- DropForeignKey
ALTER TABLE "search_request_site_query" DROP CONSTRAINT "search_request_site_query_site_query_id_fkey";

-- DropTable
DROP TABLE "search_request";

-- DropTable
DROP TABLE "search_request_site_query";

DELETE FROM "_prisma_migrations" WHERE "migration_name" = '20261223112631_search_request';
