# Tasks — 261217-1358 Vacancy freshness and daily maintenance

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/src/vacancy/freshness.spec.ts` — the unit scenarios of "Fresh posting", and each row of `design.md` §2.
- [x] NEW `apps/back/test/freshness.db-spec.ts` — "SQL condition selects the same postings", "Freshness index".
- [x] NEW `apps/back/test/daily-maintenance.db-spec.ts` — "Daily maintenance schedule", "Old snapshots are deleted". Count the statements with a spy on `$executeRaw`.

Run `pnpm --filter back test freshness` and `pnpm --filter back test:db freshness daily-maintenance`. Expected failure: `freshness.ts`, the index and the job do not exist.

## 2. Code (step 5)

- [x] NEW `apps/back/src/vacancy/freshness.ts` — `FRESH_DAYS`, `freshSince()`, `isFreshPosting()`, `freshPostingSql()` (FM1, FM2).
- [x] Use `FRESH_DAYS` (through `freshSince()`) in `apps/back/src/scrape/engine/stop-rules.ts`, `apps/back/src/vacancy/ingest.service.ts` (`matchFeed()`, the candidate window) and `apps/back/src/scrape/sites/happymonday/happymonday.adapter.ts`; remove their own 14 (FM1).
- [x] Run `pnpm --filter back db:migrate --create-only --name vacancy_fresh_index` (folder `20261221141819_vacancy_fresh_index`). Write `CREATE INDEX IF NOT EXISTS vacancy_posting_fresh_idx ON vacancy_posting ((coalesce(site_updated_at, published_at)))` and `down.sql` (rule DB8 of change `261217-1318`). Name the index in a comment of `schema.prisma`. Check both on the test database, and check that `prisma migrate diff` from the database to the schema stays empty (FM2).
- [x] NEW `apps/back/src/scrape/daily-maintenance.job.ts` — `DailyMaintenanceJob`; add it to the handler list of `worker.module.ts` (FM3).
- [x] `openspec/README.md` §10 — the term "Fresh vacancy" with `(NEW in change 261217-1358)`.
- [x] `docs/scraper-architecture.md` §5.3 — the daily job deletes the snapshots now; the closing check comes with MVP-10. §6.3 and §13 — the closing check needs a `detail` request and a "closed" marker in each adapter (FM4).
- [x] `openspec/project.md` repository map — the rows of `apps/back/src/vacancy/freshness.ts` and of the jobs of the scraper.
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

Run on 2026-12-21 in the cloud container (Node.js 26.14.0, pnpm 12.29.0, PostgreSQL 18 with the built-in locale `C.UTF-8`):

| Command                           | Result                                                                                                                                            |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm --filter @repo/shared test` | 8 files, 49 tests pass                                                                                                                            |
| `pnpm --filter back test`         | 36 files, 280 tests pass                                                                                                                          |
| `pnpm --filter back test:e2e`     | 11 files, 53 tests pass                                                                                                                           |
| `pnpm --filter back test:db`      | 13 files, 77 tests pass                                                                                                                           |
| `pnpm test:scripts`               | 45 tests pass                                                                                                                                     |
| `pnpm helpers:check`              | 0 errors                                                                                                                                          |
| `pnpm lint`                       | 0 errors, 0 warnings                                                                                                                              |
| `pnpm build`                      | 3 tasks pass                                                                                                                                      |
| `pnpm security:check`             | 0 errors, 16 review hits: the same hits as before the change                                                                                      |
| `pnpm audit --audit-level high`   | No high or critical issue. 3 `moderate` (`css-what`, change `261217-1338`) and 1 `low` (`minimatch` of `@nestjs/cli`): the same before the change |

Migration `20261221141819_vacancy_fresh_index`: `down.sql` and a new `db:deploy` pass on the test database; `prisma migrate diff` from the database to the schema is empty (the expression index is written by hand). With `enable_seqscan = off`, `EXPLAIN` of the condition `coalesce(site_updated_at, published_at) > ...` uses `vacancy_posting_fresh_idx`. `node dist/worker.js` on the development database makes the queue `scrape-maintenance` (`retry_limit` 1, `retry_delay` 600) and its schedule `0 3 * * *` in `Europe/Kyiv`.
