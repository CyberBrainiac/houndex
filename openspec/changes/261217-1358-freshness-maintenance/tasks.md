# Tasks — 261217-1358 Vacancy freshness and daily maintenance

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] NEW `apps/back/src/vacancy/freshness.spec.ts` — the unit scenarios of "Fresh posting", and each row of `design.md` §2.
- [ ] NEW `apps/back/test/freshness.db-spec.ts` — "SQL condition selects the same postings", "Freshness index".
- [ ] NEW `apps/back/test/daily-maintenance.db-spec.ts` — "Daily maintenance schedule", "Old snapshots are deleted". Count the statements with a spy on `$executeRaw`.

Run `pnpm --filter back test freshness` and `pnpm --filter back test:db freshness daily-maintenance`. Expected failure: `freshness.ts`, the index and the job do not exist.

## 2. Code (step 5)

- [ ] NEW `apps/back/src/vacancy/freshness.ts` — `FRESH_DAYS`, `freshSince()`, `isFreshPosting()`, `freshPostingSql()` (FM1, FM2).
- [ ] Use `FRESH_DAYS` (through `freshSince()`) in `apps/back/src/scrape/engine/stop-rules.ts`, `apps/back/src/vacancy/ingest.service.ts` (`matchFeed()`, the candidate window) and `apps/back/src/scrape/sites/happymonday/happymonday.adapter.ts`; remove their own 14 (FM1).
- [ ] Run `pnpm --filter back db:migrate --create-only --name vacancy_fresh_index`. Write `CREATE INDEX IF NOT EXISTS vacancy_posting_fresh_idx ON vacancy_posting ((coalesce(site_updated_at, published_at)))` and `down.sql` (rule DB8 of change `261217-1318`). Name the index in a comment of `schema.prisma`. Check both on the test database, and check that `prisma migrate diff` from the database to the schema stays empty (FM2).
- [ ] NEW `apps/back/src/scrape/daily-maintenance.job.ts` — `DailyMaintenanceJob`; add it to the handler list of `worker.module.ts` (FM3).
- [ ] `openspec/README.md` §10 — the term "Fresh vacancy" with `(NEW in change 261217-1358)`.
- [ ] `docs/scraper-architecture.md` §5.3 — the daily job deletes the snapshots now; the closing check comes with MVP-10. §6.3 and §13 — the closing check needs a `detail` request and a "closed" marker in each adapter (FM4).
- [ ] At the archive (README §9): make `openspec/specs/vacancy-freshness/spec.md` and `openspec/specs/scrape-maintenance/spec.md`.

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

```bash
pnpm security:check
```

## 4. Results

Not run yet.
