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

- [ ] `apps/back/package.json` — `pg-boss` `^12.42.0` in `dependencies` (JW4). Check on npmjs.com that the package is maintained (SEC-06.1).
- [ ] NEW `apps/back/src/common/queue/job-handler.ts` — `JobHandler<T>`, `JobContext<T>` (`id`, `data`, `signal`), the queue name rule (JW5).
- [ ] NEW `apps/back/src/common/queue/queue.service.ts` — `QueueService` with `PG_BOSS_FACTORY`, `onApplicationBootstrap()`, `beforeApplicationShutdown()` (JW3, JW6–JW9).
- [ ] NEW `apps/back/src/common/queue/queue.module.ts` — `QueueModule.forWorker(handlers)` (JW2).
- [ ] NEW `apps/back/src/worker.module.ts` — `WorkerModule` with `DatabaseModule`, `QueueModule.forWorker([])`, `ShutdownLog` and `PROCESS_NAME: 'Worker'` (JW2, JW10).
- [ ] NEW `apps/back/src/worker-bootstrap.ts` and NEW `apps/back/src/worker.ts` (JW1).
- [ ] `apps/back/src/common/lifecycle/shutdown-log.ts` — inject `PROCESS_NAME`. `apps/back/src/app.module.ts` — `PROCESS_NAME: 'Back'` (JW10).
- [ ] `apps/back/package.json` — scripts `dev:worker` and `start:worker` (JW11). Both run Node.js with `--disable-proto=delete` (SEC-03.15).
- [ ] Run `pnpm --filter back build` and check that `apps/back/dist/worker.js` exists.
- [ ] Run `pnpm --filter back dev:worker` against the development database: check `Worker is running`, then Ctrl+C and check `Worker is stopping (SIGINT)` and `Worker stopped`.
- [ ] `openspec/project.md` — §3 rows `apps/back/src/worker.ts` and `apps/back/src/common/queue/`; §4 row "Job handler": a class that implements `JobHandler`, added to the array of `worker.module.ts`; §8 commands `dev:worker`, `start:worker`.
- [ ] `openspec/README.md` §10 — the terms "Worker", "Job", "Queue", "Job handler" with `(NEW in change 261217-1319)`.
- [ ] `docs/scraper-architecture.md` §5.2 — link the worker parts to `worker.ts` and `QueueService`.
- [ ] At the archive (README §9): make `openspec/specs/job-worker/spec.md`.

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
