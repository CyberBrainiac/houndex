# Tasks — 261223-1300 Manual start of a scrape cycle

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/test/manual-cycle.db-spec.ts` — the 3 requirements of the `scrape-run` delta. Build the app with `createTestApp({ verifier })`. Read and change the jobs with a second pg-boss object, as `scrape-run.db-spec.ts` does.
- [x] `apps/back/src/common/queue/queue.service.spec.ts` — "Send-only queue in the API".
- [x] `apps/back/test/job-worker.db-spec.ts` — "Open jobs of a queue".

Run `pnpm --filter back test queue.service` and `pnpm --filter back test:db manual-cycle job-worker`. Expected failure: the route returns `404`, and `hasOpenJobs()` does not exist.

## 2. Code (step 5)

- [x] `packages/shared/src/error-codes.ts` — `SCRAPE_IN_PROGRESS` in `ErrorCodes` and `ERROR_TABLE` (MC4). `CODE_BY_STATUS` does not change.
- [x] `apps/back/src/common/queue/queue.service.ts`, `queue-sender.ts` — `hasOpenJobs(queue)` (MC8).
- [x] NEW `apps/back/src/scrape/scrape-cycle.ts` — `openCycle()` returns the row and `created`. `sendCycleJobs()` returns the sites (MC6).
- [x] `apps/back/src/scrape/scrape-cycle.job.ts` — use both functions. Its behavior does not change (MC7).
- [x] NEW `apps/back/src/scrape/manual-cycle.service.ts` — `start()`: the flow of `design.md` §3 (MC3, MC5).
- [x] NEW `apps/back/src/scrape/scrape-cycle.controller.ts` — `POST /admin/scrape-cycles` with `@HttpCode(202)` (MC1, MC2).
- [x] `apps/back/src/app.module.ts` — the controller and `ManualCycleService`.
- [x] `docs/scraper-architecture.md` §5.3 — the manual start and the busy rule. §5.4 — the endpoint. §6.1 — `slot` of a manual cycle.
- [x] `README.md` "Running the Project" — the steps of `design.md` §4.
- [x] `openspec/README.md` §10 — the terms "Manual cycle" and "Open job" with `(NEW in change 261223-1300)`. Update "Cycle": the admin can start one too.
- [x] At the archive (README §9): merge the deltas into `scrape-run` and `job-worker`, and update both purposes.

## 3. Checks

```bash
pnpm --filter @repo/shared test
```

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

Then do the steps of `design.md` §4 one time with `SCRAPER_SITES=dou`.

## Results

- Before the code: 15 tests failed. The route returned `404`, and `hasOpenJobs()` did not exist.
- After the code: the unit tests of the back app (289) and of the shared package (53), the e2e tests (57), the database tests (91), the lint, the build and `pnpm security:check` (0 errors) pass.
- Start with `SCRAPER_SITES=dou` in development: the first request returned `202`, and the second one `409`. The run ended with 3 of 3 site queries and 75 found vacancies. A second cycle in the same hour also ran.
