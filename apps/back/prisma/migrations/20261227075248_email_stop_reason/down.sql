-- AlterTable
ALTER TABLE "notification_setting" DROP COLUMN "email_stop_reason";

-- DropEnum
DROP TYPE "EmailStopReason";

DELETE FROM "_prisma_migrations" WHERE "migration_name" = '20261227075248_email_stop_reason';
