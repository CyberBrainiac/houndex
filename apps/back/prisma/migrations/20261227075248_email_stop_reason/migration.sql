-- CreateEnum
CREATE TYPE "EmailStopReason" AS ENUM ('bounced', 'complained', 'suppressed');

-- AlterTable
ALTER TABLE "notification_setting" ADD COLUMN     "email_stop_reason" "EmailStopReason";
