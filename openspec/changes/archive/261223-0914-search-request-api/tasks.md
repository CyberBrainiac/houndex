# Tasks — 261223-0914 Search request tables and API

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/src/search-request/site-query-split.spec.ts` — "Division into site queries".
- [x] NEW `apps/back/test/search-request.db-spec.ts` — the other requirements of `search-request`. Build the app with `createTestApp({ verifier })` and a fake `QueueSender`.
- [x] `apps/back/test/site-query.db-spec.ts` — "Active site queries".

Run `pnpm --filter back test site-query-split` and `pnpm --filter back test:db search-request site-query`. Expected failure: the files of `apps/back/src/search-request/` do not exist, and a linked site query is not active.

## 2. Code (step 5)

- [x] `apps/back/prisma/schema.prisma` — models `SearchRequest`, `SearchRequestSiteQuery` (`design.md` §2) (SA1–SA6).
- [x] Run `pnpm --filter back db:migrate --name search_request`. Add the partial unique index by hand (SA6). Write `down.sql` (rule DB8 of change `261217-1318`) and check it on the test database.
- [x] NEW `packages/shared/src/search-request.ts` — `SEARCH_REQUEST_LIMITS`, `SearchRequest`, `SearchSiteFilter` (SA7). Export them from `packages/shared/src/index.ts`.
- [x] NEW `apps/back/src/common/dto/id-param.dto.ts` — `IdParamDto`: `id` from 1 to 2147483647.
- [x] NEW `apps/back/src/search-request/dto/save-search-request.dto.ts` — the checks of `design.md` §3.
- [x] NEW `apps/back/src/search-request/site-query-split.ts` — `splitSearchRequest()`.
- [x] NEW `apps/back/src/search-request/search-request.service.ts` — the flow of `design.md` §4, with the owner filter in each query (SEC-01.1) (SA3, SA4, SA8, SA9, SA11).
- [x] NEW `apps/back/src/scrape/scrape-request.module.ts` — the send-only queue and `ScrapeRequestService`. Import it in `app.module.ts` in place of `QueueModule.forApi()` (SA12).
- [x] NEW `apps/back/src/search-request/search-request.controller.ts`, `search-request.module.ts`. Import the module in `app.module.ts`.
- [x] `apps/back/src/site-query/site-query.service.ts` — `ACTIVE` (SA10).
- [x] `docs/scraper-architecture.md` §1, §6.1, §6.3 — the active rule and the tables are built.
- [x] `openspec/project.md` §1 — the features that exist. §3 — row `apps/back/src/search-request/`. §4 — `IdParamDto`.
- [x] `openspec/README.md` §10 — the terms "Search request link" and "Ended link" with `(NEW in change 261223-0914)`. Update "Active site query" and "Search request".
- [x] `docs/user-data-architecture.md` — set the status of the tables to "built".
- [x] At the archive (README §9): make `openspec/specs/search-request/spec.md`, merge the delta into `site-query`.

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

Before the code, the tests failed as expected: `site-query-split.js` did not exist, the endpoints gave `404`, and the Prisma client had no link model.

Run on 2026-12-23 in the cloud container (Node.js 26.14.0, pnpm 12.29.0, PostgreSQL 18 with the built-in locale `C.UTF-8`):

| Command                           | Result                                                       |
| --------------------------------- | ------------------------------------------------------------ |
| `pnpm --filter @repo/shared test` | 9 files, 53 tests pass                                       |
| `pnpm --filter back test`         | 41 files, 303 tests pass                                     |
| `pnpm --filter back test:e2e`     | 11 files, 57 tests pass                                      |
| `pnpm --filter back test:db`      | 17 files, 142 tests pass                                     |
| `pnpm test:scripts`               | 47 tests pass                                                |
| `pnpm helpers:check`              | 0 errors                                                     |
| `pnpm lint`                       | 0 errors, 0 warnings                                         |
| `pnpm build`                      | 3 tasks pass                                                 |
| `pnpm security:check`             | 0 errors, 16 review hits: the same hits as before the change |

The migration `20261223112631_search_request` was applied, rolled back with `down.sql` and applied again on the test database. `prisma migrate diff` then shows no difference from `schema.prisma`.

Check of the built back app on the development database, with `DEV_ADMIN_TOKEN` and an `app_user` row for its session user: a search request with 2 keywords and 2 site filters made 6 site queries, 6 links and 6 query jobs in the real queue.
