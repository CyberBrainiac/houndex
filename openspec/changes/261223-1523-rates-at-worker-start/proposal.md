# 261223-1523 — Currency rates at the worker start

Status: Reviewed
Type: Feature
Depends on: 261223-1521 (the column `currency_rate.source`, `CURRENCY_SOURCE_ORDER`)
Decisions: CW1–CW4 (`design.md` §1)

## Description

The worker reads the currency rates when it starts, if the saved rates are missing, old or not from the main source. A new value of `CURRENCY_RATE_SOURCES` then works a few seconds after the restart of the worker. A new database also gets its rates at the first start.
Today the worker reads the rates only at 09:00. A salary in UAH or EUR can have no value in USD until the next morning.

## What changes

- A job handler can ask for one run at the worker start (CW1, CW2).
- `CurrencyRateJob` asks for it when the saved rates need new values (CW3).

## Impact

| Area      | Items                                                                                                                                                                                                 |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                                                                                                             |
| Files     | `apps/back/src/common/queue/job-handler.ts`, `apps/back/src/common/queue/queue.service.ts`, `apps/back/src/currency-rate/currency-rate.job.ts`, `apps/back/src/currency-rate/currency-rate.module.ts` |
| Tests     | `apps/back/src/common/queue/queue.service.spec.ts`, `apps/back/src/worker-bootstrap.spec.ts`, `apps/back/test/currency-rate.db-spec.ts`                                                               |
| Docs      | `openspec/project.md` §4 (row "Job handler") and "Environment variables", `docs/scraper-architecture.md` §5.3                                                                                         |
| Database  | No change                                                                                                                                                                                             |
| Front app | No change                                                                                                                                                                                             |

## Validation

- [x] 1. Requirements and scenarios — capability `job-worker`: 1 ADDED requirement, 5 scenarios. Capability `currency-rate`: 1 ADDED requirement, 5 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `JobHandler`, `QueueService.send()`, `QueueService.hasOpenJobs()` and `CurrencyRateJob` exist. `CURRENCY_SOURCE_ORDER` and the column `source` come from change `261223-1521`. `needsRunAtStart()` is marked NEW.
- [x] 3. No conflict — this change adds requirements and modifies none.
- [x] 4. Decisions — CW1, CW2, CW4: "Run at the worker start". CW3: "Rates at the worker start".
- [x] 5. Tests — unit tests with the fake pg-boss, and database tests of the condition. No `(journey)` mark.
- [x] 6. Migration — none.
- [x] 7. Writing rules — no banned word, active voice, present tense. No new glossary term.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261223-1523` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — not necessary: no endpoint and no new outside data.
- [x] 12. Helpers — no listed helper fits. No new helper.
