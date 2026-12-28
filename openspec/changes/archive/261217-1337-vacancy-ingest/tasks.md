# Tasks — 261217-1337 Vacancy ingest

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/src/vacancy/content-hash.spec.ts` — "Content hash". The test drafts are in NEW `apps/back/src/vacancy/test-utils.ts` (the build skips it).
- [x] NEW `apps/back/test/vacancy-ingest.db-spec.ts` — "New posting", "Known posting", "Posting matches", "Postings that need a vacancy page", "Keyword match of a feed site". Set the time with `vi.setSystemTime()`.

Run `pnpm --filter back test content-hash` and `pnpm --filter back test:db vacancy-ingest`. Expected failure: the files of `apps/back/src/vacancy/` do not exist. Result: both files fail with `Cannot find module` of `content-hash.js`.

## 2. Code (step 5)

- [x] `apps/back/prisma/schema.prisma` — enum `PostingStatus`, models `Vacancy`, `VacancyPosting`, `PostingMatch` mapped to the tables of `design.md` §2 (VI1). `SiteQuery` gets the relation `matches`.
- [x] Run `pnpm --filter back db:migrate --name vacancy_ingest` (folder `20261221091032_vacancy_ingest`). Prisma writes a list column with no `NOT NULL`: `cities` and `categories` get `NOT NULL` by hand in `migration.sql`; a later `prisma migrate diff` against the schema is empty. Write `down.sql` (rule DB8 of change `261217-1318`) and check it on the test database: up, down (no table left, no migration row), up again.
- [x] NEW `apps/back/src/vacancy/content-hash.ts` — `contentHash(draft)` (VI6).
- [x] NEW `apps/back/src/vacancy/keyword-pattern.ts` — `keywordPattern(keyword)`: escape each character that has a meaning in a PostgreSQL regular expression, add the word edges `(^|[^[:alnum:]_])` and `($|[^[:alnum:]_])` (VI10). The keyword is also put in lower case.
- [x] NEW `apps/back/src/vacancy/ingest.service.ts` — `IngestService` implements the `VACANCY_SINK` port: `save()` (VI3–VI5, VI7), `needDetail()` (VI8), `matchFeed()` with `$queryRaw` and parameters (VI9, VI10). Log only the site, the IDs and the counts (VI11). All times of a write come from the clock of the app (also `posting_match.created_at`), and the 14 days are `FRESH_DAYS` of `stop-rules.ts`. `matchFeed()` is one statement: the matched postings, the insert with `ON CONFLICT DO NOTHING`, and the counts. A known posting is matched again with no new row.
- [x] NEW `apps/back/src/vacancy/vacancy.module.ts` — exports `IngestService`.
- [x] `apps/back/src/scrape/scrape.module.ts` — bind `VACANCY_SINK` to `IngestService` in place of `NoopVacancySink`, and delete `noop-vacancy-sink.ts` (VI2). `test/scrape-engine.db-spec.ts` gets a fake sink in place of `NoopVacancySink`.
- [x] `openspec/project.md` §3 — row `apps/back/src/vacancy/`.
- [x] `openspec/README.md` §10 — the terms "Posting", "Canonical vacancy", "Posting match", "Content hash" with `(NEW in change 261217-1337)`.
- [x] `docs/scraper-architecture.md` §6.1 — `posting_match` has `created_at`, `vacancy_posting` has `categories`. §7 level 1 — the read with `FOR UPDATE` and the unique index as the guard.
- [x] `apps/back/src/scrape/engine/posting-draft.ts` — the salary `min` and `max` get the maximum of a PostgreSQL `integer` (2,147,483,647). Without it a wrong amount fails the write of the whole page; with it the card is bad (EN8 of change `261217-1331`).
- [x] At the archive (README §9): make `openspec/specs/vacancy-ingest/spec.md`.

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

| Command                           | Result                                                       |
| --------------------------------- | ------------------------------------------------------------ |
| `pnpm --filter back test`         | 28 files, 220 tests pass                                     |
| `pnpm --filter back test:e2e`     | 11 files, 53 tests pass                                      |
| `pnpm --filter back test:db`      | 7 files, 40 tests pass                                       |
| `pnpm --filter @repo/shared test` | 19 tests pass                                                |
| `pnpm test:scripts`               | 45 tests pass                                                |
| `pnpm helpers:check`              | 0 errors                                                     |
| `pnpm lint`                       | 0 errors, 0 warnings                                         |
| `pnpm build`                      | 3 tasks pass                                                 |
| `pnpm security:check`             | 0 errors, 16 review hits: the same hits as before the change |

A check of PostgreSQL with `C.UTF-8`: the pattern of `qa` does not match `QAінженер` and matches `QA інженер`.
