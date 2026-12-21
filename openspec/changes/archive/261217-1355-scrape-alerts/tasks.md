# Tasks — 261217-1355 Scrape alerts

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/test/alert-outbox.db-spec.ts` — "Alert outbox".
- [x] `apps/back/test/scrape-run.db-spec.ts` — "Alerts at the end of a run", "No private data in alerts", and the scenario "Job that ends the retries goes to the dead-letter queue".
- [x] NEW `apps/back/src/scrape/scrape-dead.job.spec.ts` — the other scenarios of "Dead site job alert". The site jobs are in `apps/back/src/scrape/`, not in `scrape/jobs/`.
- [x] `apps/back/src/scrape/scrape-queues.spec.ts` — "Enabled sites get their queues" checks the options of SR4 with `toMatchObject`: the site queues now also have `deadLetter`.
- [x] `apps/back/src/scrape/scrape-site.job.spec.ts` — the fake `ALERT_PORT` and the new methods of the run log mock.

Run `pnpm --filter back test scrape-dead` and `pnpm --filter back test:db alert-outbox scrape-run`. Expected failure: the files of `apps/back/src/alerts/` and the table `alert_event` do not exist.

## 2. Code (step 5)

- [x] `apps/back/prisma/schema.prisma` — model `AlertEvent` mapped to `alert_event` (`design.md` §2) (AL4).
- [x] Run `pnpm --filter back db:migrate --name alert_event`. Write `down.sql` (rule DB8 of change `261217-1318`) and check it on the test database.
- [x] NEW `apps/back/src/alerts/alert-port.ts` — `ALERT_PORT`, `AlertEvent` type (AL1).
- [x] NEW `apps/back/src/alerts/outbox-alert.service.ts` — the insert with `ON CONFLICT (dedup_key) DO NOTHING` and the log line (AL2, AL3).
- [x] NEW `apps/back/src/alerts/alerts.module.ts` — binds `ALERT_PORT` to `OutboxAlertService`. Import it in `worker.module.ts`.
- [x] `apps/back/src/scrape/scrape-site.job.ts` — the events of `design.md` §3 at the end of a run, with the cut message (AL5, AL8).
- [x] `apps/back/src/scrape/run-log.service.ts` — the `found` sums of the cycle and of the last earlier cycle (AL5).
- [x] `apps/back/src/scrape/scrape-queues.ts` — `deadLetter: 'scrape-dead'` in the site queue options; `siteQueueDefinitions()` gives the queue `scrape-dead` first (AL6).
- [x] NEW `apps/back/src/scrape/scrape-dead.job.ts` — `ScrapeDeadJob`; add it to the handler list of `worker.module.ts`, and `AlertsModule` to its handler modules (AL6).
- [x] `openspec/README.md` §10 — the terms "Alert event", "Alert outbox" with `(NEW in change 261217-1355)`.
- [x] `docs/scraper-architecture.md` §9 — the events of this change, and the events that later changes add (AL7).
- [x] At the archive (README §9): make `openspec/specs/scrape-alerts/spec.md`.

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
| `pnpm --filter back test`         | 34 files, 275 tests pass                                                                                                                          |
| `pnpm --filter back test:e2e`     | 11 files, 53 tests pass                                                                                                                           |
| `pnpm --filter back test:db`      | 9 files, 61 tests pass                                                                                                                            |
| `pnpm test:scripts`               | 45 tests pass                                                                                                                                     |
| `pnpm helpers:check`              | 0 errors                                                                                                                                          |
| `pnpm lint`                       | 0 errors, 0 warnings                                                                                                                              |
| `pnpm build`                      | 3 tasks pass                                                                                                                                      |
| `pnpm security:check`             | 0 errors, 16 review hits: the same hits as before the change                                                                                      |
| `pnpm audit --audit-level high`   | No high or critical issue. 3 `moderate` (`css-what`, change `261217-1338`) and 1 `low` (`minimatch` of `@nestjs/cli`): the same before the change |

Migration `20261221135728_alert_event`: `down.sql` and a new `db:deploy` pass on the test database; `prisma migrate diff` from the database to the schema is empty (the partial index and the check of `level` are written by hand). `node dist/worker.js` on the development database makes `scrape-dead` and gives the three site queues `dead_letter` `scrape-dead`, also when the site queues exist with no dead-letter queue.
