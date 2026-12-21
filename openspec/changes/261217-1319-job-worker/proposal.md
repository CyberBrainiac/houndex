# 261217-1319 — Worker process and job queue

Status: Implemented
Type: Feature
Depends on: 261217-1318 (`PrismaService`, `DATABASE_URL`, database tests)
Decisions: JW1–JW11 (`design.md` §1)

## Description

The back app gets a second process, the worker, that runs background jobs from a queue in PostgreSQL. A feature adds a job handler to one list, and the worker runs its jobs, its retries and its schedule.
Today the back app can run code only inside an HTTP request. The scrapers need long jobs on a schedule that a restart of the API does not stop.

## What changes

- NEW entry point `worker.ts`: a NestJS application context with no HTTP server (JW1).
- NEW `WorkerModule` with the one list of job handlers (JW2).
- NEW `QueueModule` with `QueueService`: one pg-boss instance in the schema `pgboss` (JW3, JW4).
- NEW interface `JobHandler`: queue name, queue options, optional schedule and the `handle()` function (JW5, JW6).
- The worker creates or updates each queue, starts one worker for each queue, and sets the schedules in Kyiv time. It removes the schedules that no handler has (JW6, JW7).
- A duplicate or wrong queue name, or a changed queue policy, stops the start of the worker (JW5, JW6).
- A job error goes to the error log with the source `job` and the queue name. The queue retries the job. An `error` event of pg-boss goes to the error log too (JW8).
- On `SIGTERM`, the worker takes no new jobs and waits up to 20 s for the active jobs (JW9).
- `ShutdownLog` writes `Worker is stopping` and `Worker stopped` in the worker (JW10).
- NEW back scripts `dev:worker` and `start:worker` (JW11).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                                                                                                                           |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                                                                                                                                                                                                                                                                                                       |
| Files     | NEW `apps/back/src/worker.ts`, NEW `apps/back/src/worker-bootstrap.ts`, NEW `apps/back/src/worker.module.ts`, NEW `apps/back/src/common/queue/queue.module.ts`, NEW `apps/back/src/common/queue/queue.service.ts`, NEW `apps/back/src/common/queue/job-handler.ts`, `apps/back/src/common/lifecycle/shutdown-log.ts`, `apps/back/src/app.module.ts`, `apps/back/package.json`, `pnpm-lock.yaml` |
| Tests     | NEW `apps/back/src/worker-bootstrap.spec.ts`, NEW `apps/back/src/common/queue/queue.service.spec.ts`, `apps/back/src/common/lifecycle/shutdown-log.spec.ts`, NEW `apps/back/test/job-worker.db-spec.ts`, NEW `apps/back/test/helpers/test-job.handler.ts`                                                                                                                                       |
| Docs      | `openspec/project.md` §3, §4 (row "Job handler"), §8, `openspec/README.md` §10, `docs/scraper-architecture.md` §5.2                                                                                                                                                                                                                                                                             |
| Database  | pg-boss makes and migrates its own schema `pgboss` at start. No Prisma migration                                                                                                                                                                                                                                                                                                                |
| Front app | No change                                                                                                                                                                                                                                                                                                                                                                                       |

## Validation

- [x] 1. Requirements and scenarios — capability `job-worker` (NEW): 7 ADDED requirements, 18 scenarios (4 added at step 4: queue name, policy change, dead letter order, pg-boss `error` event). Capability `back-lifecycle`: 1 MODIFIED requirement, 4 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `parseEnv()`, `createLogger()`, `registerProcessErrorHandlers()`, `handleStartupError()`, `logError()`, `toAppError()`, `ShutdownLog`, `PrismaService` (change `261217-1318`) exist. The worker files, `QueueModule`, `QueueService`, `JobHandler`, `PROCESS_NAME`, `TestJobHandler` and the scripts are marked NEW.
- [x] 3. No conflict — change `261217-1318` modifies other requirements. The MODIFIED "Shutdown log" keeps the text `Back` in the API.
- [x] 4. Decisions — JW1: "Worker start" and "Worker shutdown signals". JW2, JW5, JW6: "Queues of the handlers". JW3, JW4: "Queue connection". JW7: "Schedules in Kyiv time". JW8: "Job errors". JW9: "Graceful stop of jobs". JW10: MODIFIED "Shutdown log". JW11: tasks.
- [x] 5. Tests — unit tests with a fake pg-boss check the settings and the calls. The database test checks a real job run, a retry and the stop. No `(journey)` mark.
- [x] 6. Migration — no Prisma migration. pg-boss migrates its own schema under an advisory lock.
- [x] 7. Writing rules — no banned word, active voice, present tense. New terms "Worker", "Job", "Queue", "Job handler" are in the glossary task.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261217-1319` is the only folder with this ID.
- [x] 10. Diagrams — one sequence diagram in `design.md` §2 follows `diagrams.md` §1 (calls in time order).
- [x] 11. Security scenarios — not necessary: no endpoint, Server Action or page. The worker has no HTTP server.
- [x] 12. Helpers — `logError()` and `toAppError()` are reused. The change adds no helper.
