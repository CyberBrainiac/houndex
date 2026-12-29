# Tasks — 261229-1508 Freshness of Happy Monday vacancies

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/back/src/scrape/sites/happymonday/happymonday.adapter.spec.ts` — "Card of Happy Monday", "Age of a Happy Monday vacancy".
- [x] `apps/back/test/vacancy-ingest.db-spec.ts` — the scenario "Saved posting loses the update date" of "Age of a Happy Monday vacancy".

Run `pnpm --filter back test happymonday` and `pnpm --filter back test:db vacancy-ingest`. Expected failure: the draft has the `updated_at` of the feed.

## 2. Code (step 5)

- [x] `apps/back/src/scrape/sites/happymonday/happymonday.adapter.ts` — `updatedAt: null` with a comment that gives the reason (HD1).
- [x] `docs/scraper-architecture.md` — the daily update time (§4 "Happy Monday"), the date that each site gives (§1 "Fresh vacancy", §6 "Freshness").
- [x] At the archive (README §9): merge the delta into `openspec/specs/happymonday-adapter/spec.md`.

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

After the first cycle on the server, count the Happy Monday postings with a `site_updated_at`: only the postings that the feed does not have anymore.

## 4. Results

Before the code, 3 unit tests and 1 database test failed for the expected reason: the draft had the `updated_at` of the feed. After the code, the 12 tests of `happymonday.adapter.spec.ts` and the 19 tests of `vacancy-ingest.db-spec.ts` pass. The check after the first cycle on the server is open.

Run on 2026-12-29 in the cloud container (Node.js 26.15.1, pnpm 12.29.0, PostgreSQL 18), with all 6 changes `261229-1506` to `261229-1511`: 401 unit tests, 277 database tests and 59 e2e tests of the back app, 329 tests of the front app and 95 tests of `scripts/` pass. `pnpm lint`, `pnpm build` and `pnpm security:check` give 0 errors. On the real feed, 41 of 239 jobs are fresh.
