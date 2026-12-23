# 261223-0915 — Currency rates for the salary filter

Status: Implemented
Type: Feature
Depends on: none
Decisions: CR1–CR5 (`design.md` §1)

## Description

The system keeps the current rate of the hryvnia and the euro to the US dollar. The feed can then compare each salary with a minimum salary in USD. The worker reads the official rates of the National Bank of Ukraine one time each day.
Today the salaries are in 3 currencies, and the back app cannot compare them.

## What changes

- NEW table `currency_rate`: one row for each currency (CR1, CR2).
- NEW job `CurrencyRateJob` that reads the rates each day at 09:00 Kyiv time (CR3, CR4).
- NEW function `monthlySalaryUsdSql()` for the queries of the feed (CR5).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                   |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                                                                                                                                                                               |
| Files     | `apps/back/prisma/schema.prisma`, NEW `apps/back/src/currency-rate/` (`currency-rate.job.ts`, `nbu-rates.ts`, `currency-rate.module.ts`), NEW `apps/back/src/vacancy/salary-usd.ts`, `apps/back/src/common/outbound/allowed-hosts.ts`, `apps/back/src/worker.module.ts` |
| Tests     | NEW `apps/back/src/currency-rate/nbu-rates.spec.ts`, NEW `apps/back/test/currency-rate.db-spec.ts`                                                                                                                                                                      |
| Docs      | `docs/scraper-architecture.md` §5.3, `openspec/project.md` §3, `openspec/README.md` §10, `docs/user-data-architecture.md`                                                                                                                                               |
| Database  | NEW table `currency_rate` with the row `USD`                                                                                                                                                                                                                            |
| Front app | No change                                                                                                                                                                                                                                                               |

## Validation

- [x] 1. Requirements and scenarios — capability `currency-rate` (NEW): 3 ADDED requirements, 9 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `fetchJson()`, `ALLOWED_HOSTS`, `JobHandler`, `workerHandlers()` exist. The table, the job and the functions are marked NEW. The URL and the fields come from the API guide of the bank. The first code task checks them with a real request.
- [x] 3. No conflict — no open change has this table or queue.
- [x] 4. Decisions — CR1–CR4: "Daily rates", "Rates of the bank". CR5: "Monthly salary in USD".
- [x] 5. Tests — a unit test of the conversion, and database tests with a fake fetch. No `(journey)` mark.
- [x] 6. Migration — one migration with `migration.sql` and `down.sql`. The row `USD` is written by hand.
- [x] 7. Writing rules — no banned word, active voice, present tense. The new terms are in the glossary task.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261223-0915` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — no endpoint. "Response with no dollar is refused" checks the outside data (SEC-08.5).
- [x] 12. Helpers — no listed helper fits. No new helper.
