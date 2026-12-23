-- DropForeignKey
ALTER TABLE "user_identity" DROP CONSTRAINT "user_identity_user_id_fkey";

-- DropTable
DROP TABLE "app_user";

-- DropTable
DROP TABLE "user_identity";

-- DropEnum
DROP TYPE "UserRole";

-- DropEnum
DROP TYPE "IdentityProvider";

DELETE FROM "_prisma_migrations" WHERE "migration_name" = '20261223110855_user_account';
