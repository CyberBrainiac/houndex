# 261217-1357 — Scrape status endpoint and stale check

Status: Implemented
Type: Feature
Depends on: 261217-1325 (run log, `SCRAPER_SITES`), 261217-1355 (`ALERT_PORT`)
Decisions: ST1–ST7 (`design.md` §1)

## Description

The admin can see in one request what each site scraper does now: the state of the last run, the progress, the current keyword, the totals and the kind of the last error, and whether the cycle is late. A run that stopped sending signs of life shows as stale. Every 5 minutes, the worker also finds the stale runs and sends an alert.
Today the developer can see the state of a scrape only in the worker log.

## What changes

- NEW endpoint `GET /admin/scrape-status` for the role `admin` (ST1, ST6).
- NEW interface `ScrapeStatus` in `@repo/shared` (ST2).
- The state of a site, a stale run and the cycle are computed on read (ST3–ST5).
- NEW job `StaleCheckJob` that sends `job.stale` (ST7).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                                                                                                                                                |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | NEW `GET /admin/scrape-status` (role `admin`)                                                                                                                                                                                                                                                                                                                                                                        |
| Files     | NEW `apps/back/src/scrape/status/` (`scrape-status.controller.ts`, `scrape-status.service.ts`, `run-state.ts`, `scrape-status.module.ts`), NEW `apps/back/src/scrape/stale-check.job.ts`, `apps/back/src/scrape/scrape-queues.ts`, `apps/back/src/alerts/alert-port.ts`, `apps/back/src/app.module.ts`, `apps/back/src/worker.module.ts`, NEW `packages/shared/src/scrape-status.ts`, `packages/shared/src/index.ts` |
| Tests     | NEW `apps/back/test/scrape-status.db-spec.ts`, NEW `apps/back/src/scrape/status/run-state.spec.ts`, NEW `apps/back/test/stale-check.db-spec.ts`                                                                                                                                                                                                                                                                      |
| Docs      | `docs/scraper-architecture.md` §5.3, §5.4, §9, `openspec/README.md` §10, `openspec/project.md` (`SCRAPER_SITES`)                                                                                                                                                                                                                                                                                                     |
| Database  | No change                                                                                                                                                                                                                                                                                                                                                                                                            |
| Front app | No change                                                                                                                                                                                                                                                                                                                                                                                                            |

## Validation

- [x] 1. Requirements and scenarios — capability `scrape-status` (NEW): 4 ADDED requirements, 10 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `@Roles()`, `SessionVerifier`, `createTestApp()` (capability `access-control`), the run tables and `SCRAPER_SITES` (change `261217-1325`), `ALERT_PORT` (change `261217-1355`) exist. The controller, the service, `run-state.ts`, `StaleCheckJob` and `ScrapeStatus` are marked NEW.
- [x] 3. No conflict — no open change has this route. No requirement is modified.
- [x] 4. Decisions — ST1: "Scrape status access". ST2–ST5: "Status of each site". ST6: "No error details in the status". ST7: "Stale check".
- [x] 5. Tests — `http` tests (supertest) in the database test suite for the endpoint, a unit test of `isStale()`, a database test of the job. No `(journey)` mark.
- [x] 6. Migration — none.
- [x] 7. Writing rules — no banned word, active voice, present tense. "Stale run" is already a term of `docs/scraper-architecture.md` §1; it goes to the glossary task.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261217-1357` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — "Anonymous user gets no status" (SEC-01.3), "Regular user gets no status" (SEC-01.4), "Failed run shows only the kind" (SEC-05.5). The route takes no input, so there is no input check scenario.
- [x] 12. Helpers — no new helper. `isStale()` knows the run feature.
