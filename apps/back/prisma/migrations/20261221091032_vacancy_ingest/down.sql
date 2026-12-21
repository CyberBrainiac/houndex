-- DropForeignKey
ALTER TABLE "vacancy_posting" DROP CONSTRAINT "vacancy_posting_vacancy_id_fkey";

-- DropForeignKey
ALTER TABLE "posting_match" DROP CONSTRAINT "posting_match_site_query_id_fkey";

-- DropForeignKey
ALTER TABLE "posting_match" DROP CONSTRAINT "posting_match_posting_id_fkey";

-- DropTable
DROP TABLE "vacancy";

-- DropTable
DROP TABLE "vacancy_posting";

-- DropTable
DROP TABLE "posting_match";

-- DropEnum
DROP TYPE "PostingStatus";

DELETE FROM "_prisma_migrations" WHERE "migration_name" = '20261221091032_vacancy_ingest';
