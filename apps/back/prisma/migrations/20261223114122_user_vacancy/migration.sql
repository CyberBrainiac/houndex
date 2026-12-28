-- CreateEnum
CREATE TYPE "UserVacancyStatus" AS ENUM ('viewed', 'applied', 'hr_interview', 'test_task', 'tech_interview', 'c_level_interview', 'offer', 'rejected', 'not_interested');

-- CreateTable
CREATE TABLE "user_vacancy" (
    "user_id" UUID NOT NULL,
    "vacancy_id" INTEGER NOT NULL,
    "status" "UserVacancyStatus" NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "user_vacancy_pkey" PRIMARY KEY ("user_id","vacancy_id")
);

-- CreateTable
CREATE TABLE "user_vacancy_event" (
    "id" SERIAL NOT NULL,
    "user_id" UUID NOT NULL,
    "vacancy_id" INTEGER NOT NULL,
    "status" "UserVacancyStatus" NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_vacancy_event_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "user_vacancy_vacancy_id_idx" ON "user_vacancy"("vacancy_id");

-- CreateIndex
CREATE INDEX "user_vacancy_event_user_id_vacancy_id_idx" ON "user_vacancy_event"("user_id", "vacancy_id");

-- AddForeignKey
ALTER TABLE "user_vacancy" ADD CONSTRAINT "user_vacancy_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "app_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_vacancy" ADD CONSTRAINT "user_vacancy_vacancy_id_fkey" FOREIGN KEY ("vacancy_id") REFERENCES "vacancy"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_vacancy_event" ADD CONSTRAINT "user_vacancy_event_user_id_vacancy_id_fkey" FOREIGN KEY ("user_id", "vacancy_id") REFERENCES "user_vacancy"("user_id", "vacancy_id") ON DELETE CASCADE ON UPDATE CASCADE;
