# Tasks — 261217-1325 Scrape cycles and run log

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/back/src/common/config/env.spec.ts` — "Scraper sites variable".
- [x] `apps/back/src/common/queue/queue.service.spec.ts` — "Send-only queue in the API".
- [x] NEW `apps/back/src/scrape/scrape-queues.spec.ts` — "Site queues" and the scenario "Cycle job has the Kyiv schedule".
- [x] NEW `apps/back/src/scrape/scrape-site.job.spec.ts` — "Run heartbeat" (scenario "Timer writes the heartbeat in a long site query", with a mock of `RunLogService`).
- [x] NEW `apps/back/src/scrape/scrape-request.service.spec.ts` — "Request of a new site query".
- [x] NEW `apps/back/test/scrape-run.db-spec.ts` — the other scenarios of "Cycle start", "Run progress and checkpoint", "Run end states", "Run heartbeat" and "New site query job". Set the time with `vi.setSystemTime()`.
- [x] `apps/back/src/worker-bootstrap.spec.ts` — the fake pg-boss gets `getQueue()`, `createQueue()`, `work()` and `schedule()`: `WorkerModule` now has job handlers.

Run `pnpm --filter back test env queue.service scrape` and `pnpm --filter back test:db scrape-run`. Expected failure: the files of `apps/back/src/scrape/` and `SCRAPER_SITES` do not exist.

Result (2026-12-21): the tests fail for the expected reason: `SCRAPER_SITES` is not in the result of `parseEnv()`, `service.send is not a function`, `WorkerModule.register is not a function`, and `Cannot find module` for `scrape-request.service.js`, `scrape-site.job.js` and `queue-sender.js`. The 3 tests of `worker-bootstrap.spec.ts` pass.

## 2. Code (step 5)

- [ ] `apps/back/prisma/schema.prisma` — the enums and models of `design.md` §2 (SR1). Run `pnpm --filter back db:migrate --name scrape_run`. Write and check `down.sql`.
- [ ] `apps/back/src/common/config/env.ts`, `apps/back/.env.example` — `SCRAPER_SITES` (SR2).
- [ ] NEW `apps/back/src/scrape/scrape-queues.ts` — the queue names and options of SR3 and SR4, `siteQueueName(site)`.
- [ ] NEW `apps/back/src/scrape/site-query-runner.ts` — `SiteQueryRunner`, `RunTotals`, `RunContext`, the token `SITE_QUERY_RUNNER` (SR8).
- [ ] NEW `apps/back/src/scrape/noop-site-query-runner.ts` — `NoopSiteQueryRunner` (SR8).
- [ ] NEW `apps/back/src/scrape/run-log.service.ts` — the writes of the run, the checkpoint transaction, the heartbeat (SR6, SR7, SR9, SR10).
- [ ] NEW `apps/back/src/scrape/scrape-cycle.job.ts` — `ScrapeCycleJob` (SR3).
- [ ] NEW `apps/back/src/scrape/scrape-site.job.ts` — `ScrapeSiteJob` for the cycle and query jobs (SR6–SR11).
- [ ] `apps/back/src/common/queue/queue.module.ts`, `queue.service.ts`, `job-handler.ts` — `forApi(queues)` with the start at the first send, `send()`, the second parameter `imports` of `forWorker()`, NEW `queue-sender.ts` (`QueueSender`) (SR3, SR5, SR12).
- [ ] NEW `apps/back/src/scrape/scrape-request.service.ts` — `requestNewQuery()` (SR12).
- [ ] NEW `apps/back/src/scrape/scrape.module.ts`. `worker.module.ts` — `workerHandlers(env)`: `ScrapeCycleJob` and one factory provider of `ScrapeSiteJob` for each enabled site, and `WorkerModule.register(env)`; `worker-bootstrap.ts` calls it (SR5). `app.module.ts` — `QueueModule.forApi()` with the queues of all sites, and `ScrapeRequestService`.
- [ ] `apps/back/src/site-query/site-query.service.ts` — `findActive(site, id)` with the same rule as `listActive()` (SR11).
- [ ] Run the worker against the development database with `SCRAPER_SITES=dou`. Send a cycle job by hand and check the rows of `scrape_cycle`, `scrape_run` and `scrape_run_query`.
- [ ] `openspec/project.md` — §3 row `apps/back/src/scrape/`; §8 the variable `SCRAPER_SITES`.
- [ ] `openspec/README.md` §10 — the terms "Cycle", "Site job", "Query job", "Run", "Checkpoint" with `(NEW in change 261217-1325)`.
- [ ] `docs/scraper-architecture.md` §5.3, §5.4, §6.1 — the queue names, the policy `stately`, `retryLimit: 2`, the port `SITE_QUERY_RUNNER`.
- [ ] At the archive (README §9): make `openspec/specs/scrape-run/spec.md`.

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

Not run yet.
