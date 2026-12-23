# Tasks — 261223-1516 Search progress on the feed

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/test/search-progress.db-spec.ts` — the requirements of `search-progress`. Build the app with `createTestApp({ verifier })` and a fake `QueueSender`.
- [x] `apps/front/src/test/mock-back-app.ts` — `GET /search-progress`. The default is an empty list.
- [x] NEW `apps/front/src/features/search-progress/search-progress.spec.tsx` — "Search progress on the feed", with the fake timers of Vitest.
- [x] `apps/front/src/features/vacancies/vacancy-feed.spec.tsx` — "Empty feed".

Run the tests. Expected failure: the endpoint gives `404`, and the feed sends no `GET /search-progress`.

## 2. Code (step 5)

- [x] NEW `packages/shared/src/search-progress.ts` — the types of `design.md` §3. Export them from `packages/shared/src/index.ts`.
- [x] NEW `apps/back/src/site-query/fresh-site-query.ts` — `isFreshSiteQuery()` (PG3).
- [x] `apps/back/src/search-request/search-request.service.ts` — use `isFreshSiteQuery()` in place of `NOT_ACTIVE_MS`.
- [x] NEW `apps/back/src/search-progress/` — the service with the owner filter in the query (SEC-01.1), the controller and the module (PG1, PG2, PG4, PG5). Import the module in `app.module.ts`.
- [x] NEW `apps/front/src/features/search-progress/` — `getSearchProgress()`, `useSearchProgress()` and `SearchProgress` (PG6–PG9).
- [x] `apps/front/src/features/vacancies/vacancy-feed.tsx` — the progress above the list, and the text of the empty feed.
- [x] `docs/user-data-architecture.md` §5 — the endpoint.
- [x] `openspec/project.md` §1 and §3 — the endpoint and the 2 new folders.
- [x] `openspec/README.md` §10 — the terms "Search progress" and "Fresh site query" with `(NEW in change 261223-1516)`.
- [x] At the archive (README §9): make `openspec/specs/search-progress/spec.md`, and merge the delta of `vacancy-pages`.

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
pnpm --filter front test
```

```bash
pnpm lint
```

```bash
pnpm build
```

```bash
pnpm helpers:check
```

```bash
pnpm security:check
```

Check by hand with the real back app and the worker: save a search request with a new keyword, and click `Open vacancies`. The feed shows the progress, and then the vacancies with no page reload.

## 4. Results

- Tests before the code: 18 of 29 tests in the 3 files failed. The endpoint gave `404`, and the feed sent no `GET /search-progress`.
- After the code: back app 332 unit, 59 end-to-end and 209 database tests pass. Front app 309 unit and 22 journey tests pass. The builds and all checks pass.
- `isFreshSiteQuery()` replaces `NOT_ACTIVE_MS` with the same 16 hours, and the tests of `search-request` did not change.
- Check with the real DOU and Djinni in Chromium: a search request with 3 new keywords showed 12, 15 and 28 vacancies after 3, 6 and 9 seconds with no page reload. The requests then stopped.
