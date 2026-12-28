-- DropForeignKey
ALTER TABLE "email_digest" DROP CONSTRAINT "email_digest_user_id_fkey";

-- DropTable
DROP TABLE "email_digest";

-- DropEnum
DROP TYPE "EmailDigestStatus";

DELETE FROM "_prisma_migrations" WHERE "migration_name" = '20261227074556_email_digest';
