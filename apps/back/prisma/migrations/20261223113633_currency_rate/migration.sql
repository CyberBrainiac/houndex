-- CreateTable
CREATE TABLE "currency_rate" (
    "currency" CHAR(3) NOT NULL,
    "usd_rate" DECIMAL(18,10) NOT NULL,
    "rate_date" DATE NOT NULL,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "currency_rate_pkey" PRIMARY KEY ("currency"),
    -- Prisma cannot write a check: added by hand (openspec change 261223-0915, design.md §2).
    CONSTRAINT "currency_rate_usd_rate_check" CHECK ("usd_rate" > 0)
);

-- A salary in USD works before the first run of the job (CR2). Added by hand.
INSERT INTO "currency_rate" ("currency", "usd_rate", "rate_date", "updated_at")
VALUES ('USD', 1, CURRENT_DATE, CURRENT_TIMESTAMP);
