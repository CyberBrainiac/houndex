# Tasks — 261229-1508 Freshness of Happy Monday vacancies

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] `apps/back/src/scrape/sites/happymonday/happymonday.adapter.spec.ts` — "Card of Happy Monday", "Age of a Happy Monday vacancy".
- [ ] `apps/back/test/vacancy-ingest.db-spec.ts` — the scenario "Saved posting loses the update date" of "Age of a Happy Monday vacancy".

Run `pnpm --filter back test happymonday` and `pnpm --filter back test:db vacancy-ingest`. Expected failure: the draft has the `updated_at` of the feed.

## 2. Code (step 5)

- [ ] `apps/back/src/scrape/sites/happymonday/happymonday.adapter.ts` — `updatedAt: null` with a comment that gives the reason (HD1).
- [ ] `docs/scraper-architecture.md` — the daily update time (§4 "Happy Monday"), the date that each site gives (§1 "Fresh vacancy", §6 "Freshness").
- [ ] At the archive (README §9): merge the delta into `openspec/specs/happymonday-adapter/spec.md`.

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

To write after the steps 4 and 5.
