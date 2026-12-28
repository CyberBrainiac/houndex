# Tasks — 261223-1515 Front pages on the real API

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name. A test that calls `resetDemoStore()` for the search requests, the vacancies or the scrape status now makes a mock back app with the same data.

- [x] `apps/front/src/test/mock-back-app.ts` — the 11 endpoints of `design.md` §2, with the filter logic of the demo data functions (RA7). An unknown path gives `404`.
- [x] `apps/front/src/test/search-request-test-data.ts` — `siteFilters` in R1 and R2. `vacancy-test-data.ts` — `period` in each salary.
- [x] `apps/front/src/features/search-requests/*.spec.tsx` — "Edit of a search request", "Requests of the search request pages". The other requirements keep their scenarios.
- [x] NEW `apps/front/src/features/vacancies/vacancy-requests.spec.tsx` — "Requests of the vacancy pages". Delete `vacancies.api.spec.ts` with "Vacancies of the feed", "Data of one vacancy" and "Vacancies of the applications page".
- [x] NEW `apps/front/src/features/vacancies/vacancy.spec.ts` — "Salary text", "Name of a site".
- [x] `apps/front/src/features/vacancies/*.spec.tsx` — the other requirements of `vacancy-pages` keep their scenarios.
- [x] `apps/front/src/features/account/account-settings.spec.tsx` — "Account page".
- [x] `apps/front/src/features/scrape-status/scrape-status-view.spec.tsx` — "Request of the scrape status".
- [x] `apps/front/src/lib/demo/demo-store.spec.ts`, `demo-store.server.spec.ts` — "Demo store".
- [x] `apps/front/src/app/pages.spec.tsx` — "Notice of the demo data".
- [x] `apps/front/src/app/(app)/(protected)/layout.spec.tsx` — delete "Demo notice".
- [x] `apps/front/journey/vacancies.journey.ts` — "Filter form", "Button that hides a vacancy" with the mock back app.

Run the tests. Expected failure: the data functions send no request, `salaryText()` ignores the period, and `siteName()` does not exist.

## 2. Code (step 5)

- [x] `apps/front/src/features/search-requests/search-requests.api.ts` — the 5 functions (RA1).
- [x] `apps/front/src/features/search-requests/search-request.ts` — the types and the limits of `@repo/shared` (RA2).
- [x] `apps/front/src/features/search-requests/edit-search-request.tsx`, `new-search-request.tsx` — the site filters (RA3).
- [x] `apps/front/src/features/vacancies/vacancies.api.ts` — the 4 functions (RA1, RA4).
- [x] `apps/front/src/features/vacancies/vacancy.ts` — the types (RA2), `salaryText()` (RA5), `siteName()` (RA6).
- [x] `apps/front/src/features/vacancies/source-links.tsx`, `apps/front/src/features/scrape-status/scrape-status-view.tsx` — `siteName()`.
- [x] `apps/front/src/features/account/account.api.ts`, `apps/front/src/features/scrape-status/scrape-status.api.ts` (RA1).
- [x] `apps/front/src/lib/demo/` — delete `demo-vacancies.ts` and `demo-scrape-status.ts`, and make `DemoStore` smaller (RA8).
- [x] NEW `apps/front/src/components/demo-notice.tsx`. Use it in `notifications-view.tsx` and `agent-tokens.tsx`. Delete the notice in `apps/front/src/app/(app)/(protected)/layout.tsx` (RA8).
- [x] `docs/user-data-architecture.md` §7 — delete the row "The front app uses the endpoints".
- [x] `openspec/project.md` §1 — the pages with real data. §3 — the rows `features/<feature>/` and `lib/demo/`.
- [x] `openspec/README.md` §10 — "Data function" and "Demo store".
- [x] At the archive (README §9): merge the 6 deltas. In `vacancy-pages` and `search-request-pages`, replace the shared data.

## 3. Checks

```bash
pnpm --filter front test
```

```bash
pnpm --filter front test:journey --trace off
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

Check by hand with the real back app and the worker (README "Start the scraper by hand"):

1. Create a search request with the keyword `nestjs`. The table `search_request` has the row.
2. Open `/vacancies` after 1 minute. The page shows the vacancies of the sites.
3. Set the status `Applied` on a vacancy. After a page reload, the status is the same, and `/applications` has the vacancy.

## 4. Results

Before the code, 49 of 282 front tests failed as expected: the pages sent no request, `salaryText()` ignored the period, and `siteName()` did not exist.

Run on 2026-12-23 in the cloud container (Node.js 26.14.0, pnpm 12.29.0):

| Command                            | Result                             |
| ---------------------------------- | ---------------------------------- |
| `pnpm --filter front test`         | 63 files, 282 tests pass           |
| `pnpm --filter front test:journey` | 12 tests pass                      |
| `pnpm lint`                        | 0 errors, 0 warnings               |
| `pnpm build`                       | 3 tasks pass                       |
| `pnpm helpers:check`               | 0 errors                           |
| `pnpm security:check`              | 0 errors, 16 review hits as before |

Check by hand in Chromium with the back app, the worker and the real sites DOU and Djinni: `Save` sent `POST /search-requests`, and `search_request` got the row. The feed showed 3 vacancies for `NestJS`. The status `Applied` stayed after a page reload, and `/applications` had the vacancy. `/admin/scrape-status` showed the two runs.
