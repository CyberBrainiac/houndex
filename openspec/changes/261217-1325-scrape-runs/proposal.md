# 261217-1325 — Scrape cycles and run log

Status: Reviewed
Type: Feature
Depends on: 261217-1318 (`PrismaService`, `parseEnv()` with `base`), 261217-1319 (`QueueModule`, `JobHandler`, `worker.module.ts`), 261217-1324 (`site_query`, `SiteQueryService.listActive()`)
Decisions: SR1–SR12 (`design.md` §1)

## Description

The worker starts a scrape cycle at 10:00 and 18:00 Kyiv time and runs one job for each enabled site. The job runs the active site queries of its site one after another and writes its progress after each one, so a retry continues from the first site query that is not done. A new site query can run at once in its own job.
Today the worker has no scraper jobs. The developer cannot see which site query runs, how far a job got, or why it stopped.

## What changes

- NEW tables `scrape_cycle`, `scrape_run`, `scrape_run_query` (SR1).
- NEW env variable `SCRAPER_SITES` that turns sites on and off (SR2).
- NEW job `ScrapeCycleJob` on the schedule `0 10,18 * * *` Kyiv time (SR3).
- NEW job `ScrapeSiteJob` with one queue for each enabled site (SR4, SR5).
- The site job skips the site queries that are done in the cycle and writes a checkpoint after each site query (SR6, SR7).
- NEW port `SITE_QUERY_RUNNER`. This change binds a runner that does nothing; the change of the scrape engine binds the engine (SR8).
- A run ends with `done`, `blocked`, `failed` or `interrupted` (SR9).
- The run writes a heartbeat after each page and every 60 seconds (SR10).
- NEW query job for one new site query, and NEW `ScrapeRequestService.requestNewQuery()` in the API (SR11, SR12).
- NEW `QueueModule.forApi()`: a send-only pg-boss object in the API (SR12).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Files     | `apps/back/prisma/schema.prisma`, NEW migration `<timestamp>_scrape_run` (`migration.sql`, `down.sql`), `apps/back/src/common/config/env.ts`, `apps/back/.env.example`, NEW `apps/back/src/scrape/` (`scrape.module.ts`, `scrape-cycle.job.ts`, `scrape-site.job.ts`, `run-log.service.ts`, `site-query-runner.ts`, `noop-site-query-runner.ts`, `scrape-request.service.ts`, `scrape-queues.ts`), `apps/back/src/common/queue/queue.module.ts`, `apps/back/src/common/queue/queue.service.ts`, `apps/back/src/worker.module.ts`, `apps/back/src/app.module.ts` |
| Tests     | `apps/back/src/common/config/env.spec.ts`, `apps/back/src/common/queue/queue.service.spec.ts`, NEW `apps/back/src/scrape/scrape-site.job.spec.ts`, NEW `apps/back/src/scrape/scrape-request.service.spec.ts`, NEW `apps/back/src/scrape/scrape-queues.spec.ts`, NEW `apps/back/test/scrape-run.db-spec.ts`                                                                                                                                                                                                                                                      |
| Docs      | `openspec/project.md` §3, §8 (env variable), `openspec/README.md` §10, `docs/scraper-architecture.md` §5.3, §5.4, §6.1                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Database  | NEW enums `RunKind`, `RunStatus`, `RunQueryStatus`. NEW tables `scrape_cycle`, `scrape_run`, `scrape_run_query`                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Front app | No change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

## Validation

- [x] 1. Requirements and scenarios — capability `scrape-run` (NEW): 7 ADDED requirements, 17 scenarios. Capability `job-worker`: 1 ADDED requirement, 2 scenarios. Capability `back-config`: 1 ADDED requirement, 3 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — the names of changes `261217-1318`, `261217-1319` and `261217-1324` exist in those changes. The tables, enums, jobs, services, the port, `forApi()` and `SCRAPER_SITES` are marked NEW.
- [x] 3. No conflict — change `261217-1319` JW2 now allows factory providers; this change uses them. No requirement of an earlier change is modified.
- [x] 4. Decisions — SR1, SR6, SR7: "Run progress and checkpoint". SR2: "Scraper sites variable". SR3: "Cycle start". SR4, SR5: "Site queues". SR8: scenario "Runner prepare runs once for each run" and the fake runner of the tests. SR9: "Run end states". SR10: "Run heartbeat". SR11: "New site query job". SR12: "Request of a new site query", "Send-only queue in the API".
- [x] 5. Tests — unit tests check the options, the timers and the sent jobs. The database tests check the cycle rows, the checkpoints and the end states. No `(journey)` mark.
- [x] 6. Migration — one migration with `migration.sql` and `down.sql` (rule DB8 of change `261217-1318`).
- [x] 7. Writing rules — no banned word, active voice, present tense. New terms "Cycle", "Site job", "Query job", "Run", "Checkpoint" are in the glossary task.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261217-1325` is the only folder with this ID.
- [x] 10. Diagrams — the flowchart of `design.md` §3 follows `diagrams.md`: one start, each path ends at a terminal, `yes` first, the subroutine shape for the runner.
- [x] 11. Security scenarios — not necessary: no endpoint, Server Action or page. `error_message` has no line breaks (SEC-03.10).
- [x] 12. Helpers — `logError()`, `toAppError()` and `collapseSpaces()` are reused. The change adds no helper.
