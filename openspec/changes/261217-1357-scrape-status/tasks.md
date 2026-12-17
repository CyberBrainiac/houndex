# Tasks — 261217-1357 Scrape status endpoint and stale check

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] NEW `apps/back/src/scrape/status/run-state.spec.ts` — `isStale()` with the times of "Run with an old heartbeat is stale" and "Long run is stale after the expiration time".
- [ ] NEW `apps/back/test/scrape-status.db-spec.ts` — "Scrape status access", "Status of each site", "No error details in the status". Set the time with `vi.setSystemTime()`.
- [ ] NEW `apps/back/test/stale-check.db-spec.ts` — "Stale check".

Run `pnpm --filter back test run-state`, `pnpm --filter back test:db scrape-status` and `pnpm --filter back test:db stale-check`. Expected failure: the files of `apps/back/src/scrape/status/` do not exist.

## 2. Code (step 5)

- [ ] NEW `packages/shared/src/scrape-status.ts` — `ScrapeStatus`, `ScrapeSiteStatus`, `ScrapeSiteState`, `ScrapeCycleState` (`design.md` §2). Export them from `packages/shared/src/index.ts` (ST2).
- [ ] NEW `apps/back/src/scrape/status/run-state.ts` — `STALE_AFTER_SECONDS`, `isStale(run, now)` (ST4).
- [ ] NEW `apps/back/src/scrape/status/scrape-status.service.ts` — the queries and the states (ST3–ST6).
- [ ] NEW `apps/back/src/scrape/status/scrape-status.controller.ts` — `GET /admin/scrape-status` with `@Roles('admin')` (ST1).
- [ ] NEW `apps/back/src/scrape/status/scrape-status.module.ts` — import it in `app.module.ts`.
- [ ] NEW `apps/back/src/scrape/jobs/stale-check.job.ts` — `StaleCheckJob`; add it to the handler list of `worker.module.ts` (ST7).
- [ ] `openspec/README.md` §10 — the term "Stale run" with `(NEW in change 261217-1357)`.
- [ ] `docs/scraper-architecture.md` §5.4 — link the endpoint to `ScrapeStatus`; §9 — `job.stale` is sent by `StaleCheckJob`.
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
