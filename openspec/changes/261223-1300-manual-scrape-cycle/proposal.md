# 261223-1300 — Manual start of a scrape cycle

Status: Implemented
Type: Feature
Depends on: 261223-1259 (the admin session in development)
Decisions: MC1–MC8 (`design.md` §1)

## Description

The admin can start a scrape cycle at any time with one request. The back app starts it only when no site job waits or runs.
The developer can then test the scraper with no wait for 10:00 or 18:00, and a new installation gets its first vacancies at once. The scraper starts only by its schedule today.

## What changes

- NEW endpoint `POST /admin/scrape-cycles` for the role `admin` (MC1, MC2).
- The endpoint returns `409 Conflict` with the NEW error code `SCRAPE_IN_PROGRESS` while a site job waits or runs (MC3, MC4).
- A manual cycle has its own `scrape_cycle` row, so it runs all active site queries again, also in the hour of another cycle (MC5).
- The scheduled cycles at 10:00 and 18:00 do not change (MC6, MC7).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                                                                                               |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | NEW `POST /admin/scrape-cycles` (role `admin`)                                                                                                                                                                                                                                                                                                                      |
| Files     | NEW `apps/back/src/scrape/scrape-cycle.controller.ts`, NEW `apps/back/src/scrape/manual-cycle.service.ts`, NEW `apps/back/src/scrape/scrape-cycle.ts`, `apps/back/src/scrape/scrape-cycle.job.ts`, `apps/back/src/common/queue/queue.service.ts`, `apps/back/src/common/queue/queue-sender.ts`, `apps/back/src/app.module.ts`, `packages/shared/src/error-codes.ts` |
| Tests     | NEW `apps/back/test/manual-cycle.db-spec.ts`, `apps/back/src/common/queue/queue.service.spec.ts`, `apps/back/test/job-worker.db-spec.ts`                                                                                                                                                                                                                            |
| Docs      | `docs/scraper-architecture.md` §5.3, §5.4, §6.1, `README.md` "Running the Project", `openspec/README.md` §10                                                                                                                                                                                                                                                        |
| Database  | No change. `scrape_cycle.slot` keeps its unique index.                                                                                                                                                                                                                                                                                                              |
| Front app | No change                                                                                                                                                                                                                                                                                                                                                           |

## Validation

- [x] 1. Requirements and scenarios — `scrape-run`: 3 ADDED requirements, 12 scenarios. `job-worker`: 1 ADDED with 2 scenarios, 1 MODIFIED with 4 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `ScrapeCycleJob`, `QueueSender`, `QueueService`, `ScrapeRequestService`, `createTestApp()` and `findJobs()` of pg-boss 12.43.0 exist. The other names are marked NEW.
- [x] 3. No conflict — no open change modifies "Send-only queue in the API". Change `261223-0914` sends query jobs and does not use this endpoint.
- [x] 4. Decisions — MC1: "Manual cycle access". MC2, MC5: "Manual cycle". MC3, MC4, MC5: "One scrape at a time". MC6: the tasks of group 2. MC7: "Scheduled cycle starts during a manual cycle". MC8: "Open jobs of a queue", "Send-only queue in the API".
- [x] 5. Tests — database tests with supertest and unit tests with a fake pg-boss check all scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. The new terms are in the glossary task.
- [x] 8. Description — a feature explanation and the limit of today, with no history of the work.
- [x] 9. Change ID — `261223-1300` is the only folder with this ID.
- [x] 10. Diagrams — 1 flowchart: one start, two decisions with `yes` first, each path ends at a terminal.
- [x] 11. Security scenarios — SEC-01.3, SEC-01.4 and SEC-01.12 have scenarios. The endpoint has no input and no data of a customer, so SEC-02.1 and SEC-01.1 do not apply.
- [x] 12. Helpers — no helper of `docs/general-utility.md` fits. `openCycle()` and `sendCycleJobs()` belong to the scraper, not to the index.
