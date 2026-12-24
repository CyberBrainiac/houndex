# Tasks — 261224-1240 Vacancies with no salary in the feed

## 1. Database tests (step 4)

Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/back/test/vacancy-feed.db-spec.ts` — the scenarios of the minimum salary. The old scenario "Minimum salary of the search request" goes away.

Run the tests. They must fail for the expected reason: the feed hides the vacancies with no salary.

## 2. Code (step 5)

- [x] `apps/back/src/vacancy-feed/feed-sql.ts` — the condition of `design.md` §2 (MS1–MS3).
- [x] `apps/back/src/vacancy/salary-usd.ts` — the comment tells how to use the SQL in a subquery.
- [x] `apps/front/src/test/mock-back-app.ts` — the same rule for the front tests.
- [x] `docs/user-data-architecture.md` — the decision and the known limit.
- [x] At the archive (README §9): merge the delta into `openspec/specs/`.

## 3. Checks

```bash
pnpm --filter back test:db
```

```bash
pnpm --filter front test
```

```bash
pnpm build
```

```bash
pnpm lint
```

## 4. Results

Step 4 (before the code): the 4 new scenarios failed for the expected reason. The feed did not have the vacancies with no salary.

Step 5 (after the code):

- `pnpm --filter back test:db`: 218 passed.
- `pnpm --filter front test`: 309 passed. `pnpm --filter front test:journey`: 22 passed.
- `pnpm security:check` (0 errors), `pnpm helpers:check`, `pnpm build` and `pnpm lint` passed.
- Speed of the query with a minimum salary: about 90 ms for 15,000 vacancies with 30,000 postings.
