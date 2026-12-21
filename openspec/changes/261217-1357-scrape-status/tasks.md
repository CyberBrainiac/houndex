# Tasks — 261217-1357 Scrape status endpoint and stale check

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/src/scrape/status/run-state.spec.ts` — `isStale()` with the times of "Run with an old heartbeat is stale" and "Long run is stale after the expiration time".
- [x] NEW `apps/back/test/scrape-status.db-spec.ts` — "Scrape status access", "Status of each site", "No error details in the status". Set the time with `vi.setSystemTime()`.
- [x] NEW `apps/back/test/stale-check.db-spec.ts` — "Stale check".

Run `pnpm --filter back test run-state`, `pnpm --filter back test:db scrape-status` and `pnpm --filter back test:db stale-check`. Expected failure: the files of `apps/back/src/scrape/status/` do not exist.

## 2. Code (step 5)

- [ ] NEW `packages/shared/src/scrape-status.ts` — `ScrapeStatus`, `ScrapeCycleStatus`, `ScrapeSiteStatus`, `ScrapeSiteState`, `ScrapeCycleState` (`design.md` §2). Export them from `packages/shared/src/index.ts` (ST2).
- [ ] `apps/back/src/scrape/scrape-queues.ts` — NEW `SITE_EXPIRE_SECONDS` = 7200 for `expireInSeconds` of the site queues (ST4).
- [ ] NEW `apps/back/src/scrape/status/run-state.ts` — `STALE_AFTER_SECONDS`, `isStale(run, now)` (ST4).
- [ ] NEW `apps/back/src/scrape/status/scrape-status.service.ts` — the queries and the states (ST3–ST6).
- [ ] NEW `apps/back/src/scrape/status/scrape-status.controller.ts` — `GET /admin/scrape-status` with `@Roles('admin')` (ST1).
- [ ] NEW `apps/back/src/scrape/status/scrape-status.module.ts` — import it in `app.module.ts`.
- [ ] `apps/back/src/alerts/alert-port.ts` — add `job.stale` to `AlertType` (ST7).
- [ ] NEW `apps/back/src/scrape/stale-check.job.ts` — `StaleCheckJob`; add it to the handler list of `worker.module.ts` (ST7).
- [ ] `openspec/README.md` §10 — the term "Stale run" with `(NEW in change 261217-1357)`.
- [ ] `docs/scraper-architecture.md` §5.3 — the queue and the options of the stale check; §5.4 — link the endpoint to `ScrapeStatus`, the field names of `design.md` §2 and the state `interrupted`; §9 — `job.stale` is sent by `StaleCheckJob`.
- [ ] `openspec/project.md` env table — the back app and the worker need the same `SCRAPER_SITES` (ST2).
- [ ] At the archive (README §9): make `openspec/specs/scrape-status/spec.md`.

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
