-- AlterTable
ALTER TABLE "currency_rate" DROP COLUMN "source";

DELETE FROM "_prisma_migrations" WHERE "migration_name" = '20261223133224_currency_rate_source';
