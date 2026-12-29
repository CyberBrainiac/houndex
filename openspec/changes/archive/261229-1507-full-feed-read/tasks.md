# Tasks — 261229-1507 Full read of a feed in each cycle

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/back/src/scrape/engine/scrape-engine.spec.ts` — "Feed mode". NEW fixtures `feed-unchanged.json` and `feed-old.json` in `apps/back/src/scrape/engine/fixtures/`.
- [x] `apps/back/test/scrape-run.db-spec.ts` — "Run progress and checkpoint", "Run heartbeat", and "Alerts at the end of a run" of the capability `scrape-alerts`.

Run `pnpm --filter back test scrape-engine` and `pnpm --filter back test:db scrape-run`. Expected failure: the engine sends `since` in a cycle run and stops after page 1, and the run adds the totals of the site queries.

## 2. Code (step 5)

- [x] `apps/back/src/scrape/engine/scrape-engine.ts` — `since` only for a query run (FF1), and the stop rule by mode (FF2).
- [x] `apps/back/src/scrape/engine/stop-rules.ts` — `feedStopReason()` (FF2).
- [x] `apps/back/src/scrape/scrape-site.job.ts` — the totals of a run with `prepare()` (FF3). `progress()`, the checkpoint and the end of the run use the same function.
- [x] `apps/back/src/scrape/site-query-runner.ts` — the comments of `prepare()` and `progress()`.
- [x] `docs/scraper-architecture.md` — the feed read and the facts of §2 (§4 "Happy Monday"), the stop rules (§5.3), the totals (§5.4) and the row `cycle.degraded` (§9).
- [x] At the archive (README §9): merge the deltas into `scrape-engine`, `scrape-run` and `scrape-alerts`.

## 3. Checks

```bash
pnpm --filter back test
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

After the release, look at the next cycle on the server: the run of `happymonday` has 3 pages, and `found` is the `meta.total` of the feed.

## 4. Results

Before the code, 3 unit tests of "Feed mode" and 2 database tests ("Runner prepare runs once for each run", "Empty feed after a good cycle sends cycle.degraded") failed for the expected reason. After the code, the tests of the scraper pass. The check after the release is open.

Run on 2026-12-29 in the cloud container (Node.js 26.15.1, pnpm 12.29.0, PostgreSQL 18), with all 6 changes `261229-1506` to `261229-1511`: 401 unit tests, 277 database tests and 59 e2e tests of the back app, 329 tests of the front app and 95 tests of `scripts/` pass. `pnpm lint`, `pnpm build` and `pnpm security:check` give 0 errors. On the real feed, the adapter read 239 jobs on 3 pages.
