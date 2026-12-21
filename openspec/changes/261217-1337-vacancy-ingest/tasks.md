# Tasks — 261217-1337 Vacancy ingest

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/src/vacancy/content-hash.spec.ts` — "Content hash". The test drafts are in NEW `apps/back/src/vacancy/test-utils.ts` (the build skips it).
- [x] NEW `apps/back/test/vacancy-ingest.db-spec.ts` — "New posting", "Known posting", "Posting matches", "Postings that need a vacancy page", "Keyword match of a feed site". Set the time with `vi.setSystemTime()`.

Run `pnpm --filter back test content-hash` and `pnpm --filter back test:db vacancy-ingest`. Expected failure: the files of `apps/back/src/vacancy/` do not exist. Result: both files fail with `Cannot find module` of `content-hash.js`.

## 2. Code (step 5)

- [ ] `apps/back/prisma/schema.prisma` — enum `PostingStatus`, models `Vacancy`, `VacancyPosting`, `PostingMatch` mapped to the tables of `design.md` §2 (VI1).
- [ ] Run `pnpm --filter back db:migrate --name vacancy_ingest`. Write `down.sql` (rule DB8 of change `261217-1318`) and check it on the test database.
- [ ] NEW `apps/back/src/vacancy/content-hash.ts` — `contentHash(draft)` (VI6).
- [ ] NEW `apps/back/src/vacancy/keyword-pattern.ts` — `keywordPattern(keyword)`: escape each character that has a meaning in a PostgreSQL regular expression, add the word edges `(^|[^[:alnum:]_])` and `($|[^[:alnum:]_])` (VI10).
- [ ] NEW `apps/back/src/vacancy/ingest.service.ts` — `IngestService` implements the `VACANCY_SINK` port: `save()` (VI3–VI5, VI7), `needDetail()` (VI8), `matchFeed()` with `$queryRaw` and parameters (VI9, VI10). Log only the site, the IDs and the counts (VI11).
- [ ] NEW `apps/back/src/vacancy/vacancy.module.ts` — exports `IngestService`.
- [ ] `apps/back/src/scrape/scrape.module.ts` — bind `VACANCY_SINK` to `IngestService` in place of `NoopVacancySink`, and delete `noop-vacancy-sink.ts` (VI2).
- [ ] `openspec/project.md` §3 — row `apps/back/src/vacancy/`.
- [ ] `openspec/README.md` §10 — the terms "Posting", "Canonical vacancy", "Posting match", "Content hash" with `(NEW in change 261217-1337)`.
- [ ] `docs/scraper-architecture.md` §6.1 — `posting_match` has `created_at`, `vacancy_posting` has `categories`. §7 level 1 — the read with `FOR UPDATE` and the unique index as the guard.
- [ ] At the archive (README §9): make `openspec/specs/vacancy-ingest/spec.md`.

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
