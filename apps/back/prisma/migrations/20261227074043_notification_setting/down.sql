-- DropForeignKey
ALTER TABLE "notification_setting" DROP CONSTRAINT "notification_setting_user_id_fkey";

-- DropTable
DROP TABLE "notification_setting";

DELETE FROM "_prisma_migrations" WHERE "migration_name" = '20261227074043_notification_setting';
