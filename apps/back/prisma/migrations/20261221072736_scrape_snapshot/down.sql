-- DropForeignKey
ALTER TABLE "scrape_snapshot" DROP CONSTRAINT "scrape_snapshot_run_id_fkey";

-- DropTable (its indexes go with it)
DROP TABLE "scrape_snapshot";

DELETE FROM "_prisma_migrations" WHERE "migration_name" = '20261221072736_scrape_snapshot';
