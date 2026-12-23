# Tasks — 261223-1515 Front pages on the real API

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name. A test that calls `resetDemoStore()` for the search requests, the vacancies or the scrape status now makes a mock back app with the same data.

- [ ] `apps/front/src/test/mock-back-app.ts` — the 11 endpoints of `design.md` §2, with the filter logic of the demo data functions (RA7). An unknown path gives `404`.
- [ ] `apps/front/src/test/search-request-test-data.ts` — `siteFilters` in R1 and R2. `vacancy-test-data.ts` — `period` in each salary.
- [ ] `apps/front/src/features/search-requests/*.spec.tsx` — "Edit of a search request", "Requests of the search request pages". The other requirements keep their scenarios.
- [ ] `apps/front/src/features/vacancies/vacancies.api.spec.ts` — "Requests of the vacancy pages". Delete "Vacancies of the feed", "Data of one vacancy" and "Vacancies of the applications page".
- [ ] NEW `apps/front/src/features/vacancies/vacancy.spec.ts` — "Salary text", "Name of a site".
- [ ] `apps/front/src/features/vacancies/*.spec.tsx` — the other requirements of `vacancy-pages` keep their scenarios.
- [ ] `apps/front/src/features/account/account-settings.spec.tsx` — "Account page".
- [ ] `apps/front/src/features/scrape-status/scrape-status-view.spec.tsx` — "Request of the scrape status".
- [ ] `apps/front/src/lib/demo/demo-store.spec.ts`, `demo-store.server.spec.ts` — "Demo store".
- [ ] `apps/front/src/features/notifications/`, `agent-access/` — "Notice of the demo data".
- [ ] `apps/front/src/app/(app)/(protected)/layout.spec.tsx` — delete "Demo notice".
- [ ] `apps/front/journey/vacancies.journey.ts` — "Filter form", "Button that hides a vacancy" with the mock back app.

Run the tests. Expected failure: the data functions send no request, `salaryText()` ignores the period, and `siteName()` does not exist.

## 2. Code (step 5)

- [ ] `apps/front/src/features/search-requests/search-requests.api.ts` — the 5 functions (RA1).
- [ ] `apps/front/src/features/search-requests/search-request.ts` — the types and the limits of `@repo/shared` (RA2).
- [ ] `apps/front/src/features/search-requests/edit-search-request.tsx`, `new-search-request.tsx` — the site filters (RA3).
- [ ] `apps/front/src/features/vacancies/vacancies.api.ts` — the 4 functions (RA1, RA4).
- [ ] `apps/front/src/features/vacancies/vacancy.ts` — the types (RA2), `salaryText()` (RA5), `siteName()` (RA6).
- [ ] `apps/front/src/features/vacancies/source-links.tsx`, `apps/front/src/features/scrape-status/scrape-status-view.tsx` — `siteName()`.
- [ ] `apps/front/src/features/account/account.api.ts`, `apps/front/src/features/scrape-status/scrape-status.api.ts` (RA1).
- [ ] `apps/front/src/lib/demo/` — delete `demo-vacancies.ts` and `demo-scrape-status.ts`, and make `DemoStore` smaller (RA8).
- [ ] NEW `apps/front/src/components/demo-notice.tsx`. Use it in `notifications-view.tsx` and `agent-tokens.tsx`. Delete the notice in `apps/front/src/app/(app)/(protected)/layout.tsx` (RA8).
- [ ] `docs/user-data-architecture.md` §7 — delete the row "The front app uses the endpoints".
- [ ] `openspec/project.md` §1 — the pages with real data. §3 — the rows `features/<feature>/` and `lib/demo/`.
- [ ] `openspec/README.md` §10 — "Data function" and "Demo store".
- [ ] At the archive (README §9): merge the 6 deltas. In `vacancy-pages` and `search-request-pages`, replace the shared data.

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
