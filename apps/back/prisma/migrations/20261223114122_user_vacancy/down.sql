-- DropForeignKey
ALTER TABLE "user_vacancy" DROP CONSTRAINT "user_vacancy_user_id_fkey";

-- DropForeignKey
ALTER TABLE "user_vacancy" DROP CONSTRAINT "user_vacancy_vacancy_id_fkey";

-- DropForeignKey
ALTER TABLE "user_vacancy_event" DROP CONSTRAINT "user_vacancy_event_user_id_vacancy_id_fkey";

-- DropTable
DROP TABLE "user_vacancy";

-- DropTable
DROP TABLE "user_vacancy_event";

-- DropEnum
DROP TYPE "UserVacancyStatus";

DELETE FROM "_prisma_migrations" WHERE "migration_name" = '20261223114122_user_vacancy';
