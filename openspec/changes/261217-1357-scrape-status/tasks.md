# Tasks — 261217-1357 Scrape status endpoint and stale check

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/src/scrape/status/run-state.spec.ts` — `isStale()` with the times of "Run with an old heartbeat is stale" and "Long run is stale after the expiration time".
- [x] NEW `apps/back/test/scrape-status.db-spec.ts` — "Scrape status access", "Status of each site", "No error details in the status". Set the time with `vi.setSystemTime()`.
- [x] NEW `apps/back/test/stale-check.db-spec.ts` — "Stale check".

Run `pnpm --filter back test run-state`, `pnpm --filter back test:db scrape-status` and `pnpm --filter back test:db stale-check`. Expected failure: the files of `apps/back/src/scrape/status/` do not exist.

## 2. Code (step 5)

- [x] NEW `packages/shared/src/scrape-status.ts` — `ScrapeStatus`, `ScrapeCycleStatus`, `ScrapeSiteStatus`, `ScrapeSiteState`, `ScrapeCycleState` (`design.md` §2). Export them from `packages/shared/src/index.ts` (ST2).
- [x] `apps/back/src/scrape/scrape-queues.ts` — NEW `SITE_EXPIRE_SECONDS` = 7200 for `expireInSeconds` of the site queues (ST4).
- [x] NEW `apps/back/src/scrape/status/run-state.ts` — `STALE_AFTER_SECONDS`, `isStale(run, now)` (ST4).
- [x] NEW `apps/back/src/scrape/status/scrape-status.service.ts` — the queries and the states (ST3–ST6).
- [x] NEW `apps/back/src/scrape/status/scrape-status.controller.ts` — `GET /admin/scrape-status` with `@Roles('admin')` (ST1).
- [x] NEW `apps/back/src/scrape/status/scrape-status.module.ts` — import it in `app.module.ts`.
- [x] `apps/back/src/alerts/alert-port.ts` — add `job.stale` to `AlertType` (ST7).
- [x] NEW `apps/back/src/scrape/stale-check.job.ts` — `StaleCheckJob`; add it to the handler list of `worker.module.ts` (ST7).
- [x] `openspec/README.md` §10 — the term "Stale run" with `(NEW in change 261217-1357)`.
- [x] `docs/scraper-architecture.md` §5.3 — the queue and the options of the stale check; §5.4 — link the endpoint to `ScrapeStatus`, the field names of `design.md` §2 and the state `interrupted`; §9 — `job.stale` is sent by `StaleCheckJob`.
- [x] `openspec/project.md` env table — the back app and the worker need the same `SCRAPER_SITES` (ST2); repository map row of `apps/back/src/scrape/status/`.
- [x] At the archive@@ (README §9): make `openspec/specs/scrape-status/spec.md`.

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

Run on 2026-12-21 in the cloud container (Node.js 26.14.0, pnpm 12.29.0, PostgreSQL 18 with the built-in locale `C.UTF-8`):

| Command                           | Result                                                                                                                                            |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm --filter @repo/shared test` | 8 files, 49 tests pass                                                                                                                            |
| `pnpm --filter back test`         | 35 files, 277 tests pass                                                                                                                          |
| `pnpm --filter back test:e2e`     | 11 files, 53 tests pass (the route list check also sends `GET /admin/scrape-status` with no session: `401`)                                       |
| `pnpm --filter back test:db`      | 11 files, 71 tests pass                                                                                                                           |
| `pnpm test:scripts`               | 45 tests pass                                                                                                                                     |
| `pnpm helpers:check`              | 0 errors                                                                                                                                          |
| `pnpm lint`                       | 0 errors, 0 warnings                                                                                                                              |
| `pnpm build`                      | 3 tasks pass                                                                                                                                      |
| `pnpm security:check`             | 0 errors, 16 review hits: the same hits as before the change                                                                                      |
| `pnpm audit --audit-level high`   | No high or critical issue. 3 `moderate` (`css-what`, change `261217-1338`) and 1 `low` (`minimatch` of `@nestjs/cli`): the same before the change |

`node dist/worker.js` on the development database makes the queue `scrape-stale-check` (`retry_limit` 0) and its schedule `*/5 * * * *` in `Europe/Kyiv`. `node dist/main.js` answers `GET /admin/scrape-status` with no session with `401` and the error code `UNAUTHORIZED`.
