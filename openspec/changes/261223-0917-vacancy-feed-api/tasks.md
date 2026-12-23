# Tasks — 261223-0917 Vacancy feed API

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/src/vacancy-feed/vacancy-view.spec.ts` — "Main posting of a vacancy".
- [x] NEW `apps/back/test/vacancy-feed.db-spec.ts` — the other requirements. Build the app with `createTestApp({ verifier })`. Set the time with `vi.setSystemTime()`.
- [x] `apps/back/test/input-validation.e2e-spec.ts` — "Page size".

Run `pnpm --filter back test vacancy-view` and `pnpm --filter back test:db vacancy-feed`. Run `pnpm --filter back test:e2e input-validation`. Expected failure: the files of `apps/back/src/vacancy-feed/` do not exist, and a large `skip` gives `200`.

## 2. Code (step 5)

- [x] NEW `packages/shared/src/vacancy.ts` — the types of `design.md` §2 (VA9). Export them from `packages/shared/src/index.ts`.
- [x] `apps/back/src/common/dto/page-query.dto.ts` — the maximum of `skip` (VA5).
- [x] `apps/back/src/site-query/site-query.service.ts` — rename `clean()` to `normalizeText()` and export it (VA4).
- [x] `apps/back/src/user-vacancy/vacancy-access.ts` — `foundByJoinSql()` and `checkVacancyAccess()` with the `404`. `user-vacancy.service.ts` uses it too (VA7).
- [x] NEW `apps/back/src/vacancy-feed/dto/feed-query.dto.ts` — extends `PageQueryDto` (VA4).
- [x] NEW `apps/back/src/vacancy-feed/feed-sql.ts` — the query of `design.md` §3 with `Prisma.sql`, `freshPostingSql()` and `monthlySalaryUsdSql()` (VA1–VA5).
- [x] NEW `apps/back/src/vacancy-feed/vacancy-view.ts` — `sortPostings()`, `toVacancy()`, `toVacancyDetails()` (VA6, VA9).
- [x] NEW `apps/back/src/vacancy-feed/vacancy-feed.service.ts` — `list()`, `get()`, `applications()` (VA5, VA7, VA8).
- [x] NEW `apps/back/src/vacancy-feed/vacancy-feed.controller.ts`, `vacancy-feed.module.ts`. Import the module in `app.module.ts`.
- [x] `docs/scraper-architecture.md` §6.3 — link the feed query.
- [x] `openspec/project.md` §1 — the features that exist. §3 — row `apps/back/src/vacancy-feed/`. §4 — the maximum of `skip`.
- [x] `openspec/README.md` §10 — the term "Main posting" with `(NEW in change 261223-0917)`.
- [x] `docs/user-data-architecture.md` — set the status of the endpoints to "built".
- [ ] At the archive (README §9): make `openspec/specs/vacancy-feed/spec.md`, merge the delta into `input-validation`.

## 3. Checks

```bash
pnpm --filter @repo/shared test
```

```bash
pnpm --filter back test
```

```bash
pnpm --filter back test:e2e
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

Before the code, the tests failed as expected: `vacancy-view.js` did not exist, the endpoints gave `404`, and a large `skip` gave `200`.

Run on 2026-12-23 in the cloud container (Node.js 26.14.0, pnpm 12.29.0, PostgreSQL 18 with the built-in locale `C.UTF-8`):

| Command                           | Result                                                       |
| --------------------------------- | ------------------------------------------------------------ |
| `pnpm --filter @repo/shared test` | 9 files, 53 tests pass                                       |
| `pnpm --filter back test`         | 43 files, 309 tests pass                                     |
| `pnpm --filter back test:e2e`     | 11 files, 58 tests pass                                      |
| `pnpm --filter back test:db`      | 20 files, 187 tests pass                                     |
| `pnpm test:scripts`               | 47 tests pass                                                |
| `pnpm helpers:check`              | 0 errors                                                     |
| `pnpm lint`                       | 0 errors, 0 warnings                                         |
| `pnpm build`                      | 3 tasks pass                                                 |
| `pnpm security:check`             | 0 errors, 16 review hits: the same hits as before the change |

Check of the built back app on the development database, with `DEV_ADMIN_TOKEN` and an `app_user` row for its session user: 23000 vacancies with 30000 postings, and 10582 vacancies in the feed. `GET /vacancies` answered in about 80 ms, also with `take=100&skip=5000`, and `GET /vacancies/:id` in about 11 ms.
