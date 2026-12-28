-- AlterTable
-- The rows of before the key get `legacy:<id>`, which no new key can be: the column is
-- added as null, filled, then set NOT NULL (openspec change 261217-1354, CD1).
ALTER TABLE "vacancy" ADD COLUMN     "dedup_key" VARCHAR(520);

UPDATE "vacancy" SET "dedup_key" = 'legacy:' || "id";

ALTER TABLE "vacancy" ALTER COLUMN "dedup_key" SET NOT NULL;

-- CreateIndex
CREATE INDEX "vacancy_dedup_key_idx" ON "vacancy"("dedup_key");
