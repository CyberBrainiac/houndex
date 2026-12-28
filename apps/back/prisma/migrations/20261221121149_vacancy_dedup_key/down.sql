-- DropIndex
DROP INDEX "vacancy_dedup_key_idx";

-- AlterTable
ALTER TABLE "vacancy" DROP COLUMN "dedup_key";

DELETE FROM "_prisma_migrations" WHERE "migration_name" = '20261221121149_vacancy_dedup_key';
