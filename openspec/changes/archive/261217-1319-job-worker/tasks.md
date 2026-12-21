# Tasks — 261217-1319 Worker process and job queue

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/test/helpers/test-job.handler.ts` — `TestJobHandler` with the queue `test-job` and a `handle()` that a test can set.
- [x] NEW `apps/back/src/worker-bootstrap.spec.ts` — "Worker start", "Worker shutdown signals". Close the context at the end of each test.
- [x] NEW `apps/back/src/common/queue/queue.service.spec.ts` — "Queue connection", the unit scenarios of "Queues of the handlers" (with the queue name, the policy change and the dead letter order), "Schedules in Kyiv time", "Job errors" (with the pg-boss `error` event) and "Graceful stop of jobs".
- [x] `apps/back/src/common/lifecycle/shutdown-log.spec.ts` — the MODIFIED "Shutdown log" with `PROCESS_NAME`.
- [x] NEW `apps/back/test/job-worker.db-spec.ts` — "Job runs in its handler", "Failed job runs again", "Stop waits for the active job". Use a new queue name for each test, for example `test-job-<n>`, and delete the queues at the end.

Run `pnpm --filter back test worker-bootstrap queue.service shutdown-log` and `pnpm --filter back test:db job-worker`. Expected failures:

- The worker and queue scenarios: `worker-bootstrap.ts` and `queue.service.ts` do not exist.
- The two worker scenarios of "Shutdown log": the text is `Back is stopping`.

## 2. Code (step 5)

- [x] `apps/back/package.json` — `pg-boss` `^12.42.0` in `dependencies` (JW4). Check on npmjs.com that the package is maintained (SEC-06.1).
- [x] NEW `apps/back/src/common/queue/job-handler.ts` — `JobHandler<T>`, `JobContext<T>` (`id`, `data`, `signal`), the queue name rule (JW5).
- [x] NEW `apps/back/src/common/queue/queue.service.ts` — `QueueService` with `PG_BOSS_FACTORY`, `onApplicationBootstrap()`, `beforeApplicationShutdown()` (JW3, JW6–JW9).
- [x] NEW `apps/back/src/common/queue/queue.module.ts` — `QueueModule.forWorker(handlers)` (JW2).
- [x] NEW `apps/back/src/worker.module.ts` — `WorkerModule` with `DatabaseModule`, `QueueModule.forWorker([])`, `ShutdownLog` and `PROCESS_NAME: 'Worker'` (JW2, JW10).
- [x] NEW `apps/back/src/worker-bootstrap.ts` and NEW `apps/back/src/worker.ts` (JW1).
- [x] `apps/back/src/common/lifecycle/shutdown-log.ts` — inject `PROCESS_NAME`. `apps/back/src/app.module.ts` — `PROCESS_NAME: 'Back'` (JW10).
- [x] `apps/back/package.json` — scripts `dev:worker` and `start:worker` (JW11). Both run Node.js with `--disable-proto=delete` (SEC-03.15).
- [x] Run `pnpm --filter back build` and check that `apps/back/dist/worker.js` exists.
- [x] Run `pnpm --filter back dev:worker` against the development database: check `Worker is running`, then Ctrl+C and check `Worker is stopping (SIGINT)` and `Worker stopped`. See the note in §4.
- [x] `openspec/project.md` — §3 rows `apps/back/src/worker.ts` and `apps/back/src/common/queue/`; §4 row "Job handler": a class that implements `JobHandler`, added to the array of `worker.module.ts`; §8 commands `dev:worker`, `start:worker`.
- [x] `openspec/README.md` §10 — the terms "Worker", "Job", "Queue", "Job handler" with `(NEW in change 261217-1319)`.
- [x] `docs/scraper-architecture.md` §5.2 — link the worker parts to `worker.ts` and `QueueService`.
- [x] At the archive (README §9): make `openspec/specs/job-worker/spec.md`.

## 3. Checks

```bash
pnpm --filter back test
```

```bash
pnpm --filter back test:e2e
```

```bash
pnpm --filter back test:db
```

```bash
pnpm lint
```

```bash
pnpm build
```

```bash
pnpm security:check
```

## 4. Results

Before the code (step 4, 2026-12-21):

- `pnpm --filter back test worker-bootstrap queue.service shutdown-log`: `worker-bootstrap.spec.ts` and `queue.service.spec.ts` failed, `worker-bootstrap.ts` and `queue.service.ts` do not exist. The two worker scenarios of "Shutdown log" failed: the text is `Back is stopping` and `Back stopped`.
- `pnpm --filter back test:db job-worker`: failed, the package `pg-boss` and `queue.module.ts` do not exist.

After the code (step 5, 2026-12-21), all with the local PostgreSQL 18:

- `pnpm --filter back test`: 18 files, 159 tests passed.
- `pnpm --filter back test:e2e`: 11 files, 53 tests passed.
- `pnpm --filter back test:db`: 2 files, 6 tests passed (a job test takes 2–4 s).
- `pnpm lint`, `pnpm build`, `pnpm helpers:check`, `pnpm test:scripts` (45 tests): passed. `apps/back/dist/worker.js` exists.
- `pnpm security:check`: 0 errors, 16 review hits (no new hit). `pnpm audit --audit-level high`: passed (1 low).
- `pg-boss` 12.43.0 (SEC-06.1): MIT, repository `timgit/pg-boss`, last release 2026-12-17. It adds the peer dependency `@opentelemetry/api`.
- Docker image `template-back`: built, the smoke tests of the back image passed (4). `node --disable-proto=delete apps/back/dist/worker.js` in the image logged `Worker is running`, then `Worker is stopping (SIGTERM)` and `Worker stopped` at `docker stop`, exit code 0.
- `start:worker` with `SIGTERM`: the same three lines, then the process ended.
- `dev:worker` with Ctrl+C: `Worker is stopping (SIGINT)`, but sometimes no `Worker stopped`. The Nest CLI in watch mode ends the child process when the CLI exits itself. The worker code is correct (see `start:worker`), so this is a limit of the watch mode only. `openspec/project.md` §8 tells it.
