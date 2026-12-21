-- DropIndex
DROP INDEX IF EXISTS "vacancy_posting_fresh_idx";

DELETE FROM "_prisma_migrations" WHERE "migration_name" = '20261221141819_vacancy_fresh_index';
