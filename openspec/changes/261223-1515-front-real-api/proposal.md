# 261223-1515 — Front pages on the real API

Status: Implemented
Type: Feature, bug fix
Depends on: 261223-1514 (the session cookie, the mock back app)
Implements: 261223-0911 (`DELETE /me`), 261223-0914 (search requests), 261223-0916 (vacancy statuses), 261223-0917 (feed and applications), 261217-1357 (scrape status)
Decisions: RA1–RA8 (`design.md` §1)

## Description

A customer saves a search request in the database, reads the real vacancies and gives them a status. The account deletion and the scrape status page also use the back app.
Today these pages keep all data in the memory of the browser, and the front app sends no request to the back app.

The table has the problems that appear when a page gets the data of the back app with no other change:

| #   | Actual behavior                                                                                    | Expected behavior                                         | Risk   |
| --- | -------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ------ |
| 1   | A customer edits a search request in the form. The back app deletes its site filters.              | The site filters stay.                                    | High   |
| 2   | A vacancy with a salary for an hour or a year shows only the amount, for example `40 USD`.         | The card shows the period, for example `40 USD per hour`. | Medium |
| 3   | The page of the applications expects a list. The back app gives pages of 100 applications at most. | The page shows all applications.                          | Medium |

## What changes

- 11 data functions of the front app call the back app (RA1).
- The front app uses the types, the lists and the limits of `@repo/shared` (RA2).
- An edit keeps the site filters of the search request (RA3).
- The page of the applications loads all pages of the list (RA4).
- The salary shows its period (RA5).
- The demo filter logic goes to the mock back app of the tests (RA7).
- Only the notifications and the agent access keep demo data, and only these 2 pages show the notice (RA8).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                                                                                                                             |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change. The front app starts to use 11 endpoints (`design.md` §2).                                                                                                                                                                                                                                                                                                                             |
| Pages     | `/search-requests`, `/search-requests/new`, `/search-requests/[id]`, `/vacancies`, `/vacancies/[id]`, `/applications`, `/settings`, `/admin/scrape-status`                                                                                                                                                                                                                                        |
| Files     | In `apps/front/src/features/`: `search-requests/`, `vacancies/`, `account/account.api.ts`, `scrape-status/`, `notifications/notifications-view.tsx`, `agent-access/agent-tokens.tsx`. NEW `apps/front/src/components/demo-notice.tsx`. `apps/front/src/lib/demo/demo-store.ts`, `demo-data.ts`. DELETED `demo-vacancies.ts`, `demo-scrape-status.ts`. `apps/front/src/app/(protected)/layout.tsx` |
| Tests     | The specs next to these files, `apps/front/src/test/mock-back-app.ts`, `vacancy-test-data.ts`, `search-request-test-data.ts`, `apps/front/journey/vacancies.journey.ts`                                                                                                                                                                                                                           |
| Docs      | `docs/user-data-architecture.md` §7, `openspec/project.md` §1, §3, `openspec/README.md` §10                                                                                                                                                                                                                                                                                                       |
| Database  | No change                                                                                                                                                                                                                                                                                                                                                                                         |

## Validation

- [x] 1. Requirements and scenarios — 6 deltas: 6 ADDED requirements with 16 scenarios, 5 MODIFIED, 4 REMOVED with a reason. Each scenario has WHEN and THEN.
- [x] 2. Names exist — the 11 endpoints and the types of `@repo/shared` exist. `createMockBackApp()` comes from change `261223-1514`. `siteName()` and `DemoNotice` are marked NEW.
- [x] 3. No conflict — change `261223-1516` modifies "Empty feed", and this change does not.
- [x] 4. Decisions — RA1: "Requests of the search request pages", "Requests of the vacancy pages", "Request of the scrape status", "Account page". RA2: the tasks of the types. RA3: "Edit of a search request". RA4: "All pages of the applications". RA5: "Salary text". RA6: "Name of a site". RA7: the task of the mock back app. RA8: "Demo store", "Notice of the demo data".
- [x] 5. Tests — unit tests with a mock `fetch` check the scenarios. 2 scenarios have the `(journey)` mark.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. No new term.
- [x] 8. Description — a feature explanation and a bug table, with no history of the work.
- [x] 9. Change ID — `261223-1515` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — SEC-01.2 and SEC-01.4 have scenarios. "Guard of each protected page" has the case "no session". The back app has the case "cross-site request" for its endpoints.
- [x] 12. Helpers — uses `safeHttpUrl()`. `siteName()` knows the sites, so it is a function of the feature, not a helper.
