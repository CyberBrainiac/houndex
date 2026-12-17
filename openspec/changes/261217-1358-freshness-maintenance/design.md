# Design — 261217-1358 Vacancy freshness and daily maintenance

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Reason                                                                                                                                                                                                        |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FM1 | NEW `apps/back/src/vacancy/freshness.ts`: `FRESH_DAYS` = 14, `freshSince(now)` = now minus 14 days, and `isFreshPosting(posting, now)`: `coalesce(site_updated_at, published_at)` is after `freshSince(now)`. The stop rule of the engine (change `261217-1331`), `matchFeed()` (change `261217-1337`), the candidate window (change `261217-1354`) and the first `since` of Happy Monday (change `261217-1338`) use `FRESH_DAYS` in place of their own 14. | MVP-04: a vacancy is fresh for 14 days. One constant keeps the rules equal.                                                                                                                                   |
| FM2 | NEW `FRESH_POSTING_SQL`: the SQL condition of FM1 as a `Prisma.sql` fragment with the time as a parameter. NEW expression index `vacancy_posting_fresh_idx` on `(coalesce(site_updated_at, published_at))`.                                                                                                                                                                                                                                                 | The feed (MVP-06) and `matchFeed()` select fresh postings. Freshness is computed on read, so no job writes a "hidden" flag (`docs/scraper-architecture.md` §3). The index makes the condition one range scan. |
| FM3 | NEW `DailyMaintenanceJob` in the worker: queue `scrape-maintenance`, schedule `0 3 * * *` (Kyiv time), options `{ retryLimit: 1, retryDelay: 600 }`. It deletes the rows of `scrape_snapshot` with `created_at` older than 30 days, 500 rows in one statement, until a statement deletes fewer than 500 rows, and logs the count. It checks the job signal between two statements.                                                                          | `docs/scraper-architecture.md` §8.2. Short statements keep the locks short and let the worker stop at a deploy.                                                                                               |
| FM4 | The closing check of `docs/scraper-architecture.md` §6.3 is not in this change. It checks only the postings with a user status (MVP-10), and no user status exists yet. The change of the user statuses adds it to `DailyMaintenanceJob`, with a `detail` request and a "closed" marker in each adapter.                                                                                                                                                    | A job with no input is code with no test value. The decision "closing check only for postings with a user status" stays.                                                                                      |

## 2. Freshness examples

`now` is 2026-12-17T10:00:00Z, so `freshSince(now)` is 2026-12-03T10:00:00Z.

| `published_at` | `site_updated_at` | Fresh |
| -------------- | ----------------- | ----- |
| 2026-12-10     | `null`            | Yes   |
| 2026-11-20     | 2026-12-14        | Yes   |
| 2026-12-02     | `null`            | No    |
| 2026-12-10     | 2026-12-01        | No    |

The last row is real: a site can give an update date that is older than the first date that the scraper saw. The rule uses the date of the site.
