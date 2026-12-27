-- CreateEnum
CREATE TYPE "EmailDigestStatus" AS ENUM ('pending', 'sent', 'failed');

-- CreateTable
CREATE TABLE "email_digest" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "day" DATE NOT NULL,
    "status" "EmailDigestStatus" NOT NULL DEFAULT 'pending',
    "found_until" TIMESTAMPTZ NOT NULL,
    "message" JSON,
    "error_kind" VARCHAR(20),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sent_at" TIMESTAMPTZ,

    CONSTRAINT "email_digest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "email_digest_user_id_day_key" ON "email_digest"("user_id", "day");

-- AddForeignKey
ALTER TABLE "email_digest" ADD CONSTRAINT "email_digest_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "app_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
