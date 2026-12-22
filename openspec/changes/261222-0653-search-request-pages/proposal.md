# 261222-0653 — Search request pages

Status: Implemented
Type: Feature
Depends on: 261222-0652 (the pages `/search-requests`, `/search-requests/new`, `/search-requests/[id]`, `parseId()`)
Decisions: SP1–SP11 (`design.md` §1)

## Description

A customer creates, reads, edits and deletes the search requests that tell Houndex which vacancies to find. A search request has 1–10 keywords, the words to exclude from the titles, and a minimum salary. A customer can have 2 search requests.
The back app has no search requests of customers yet, so the pages work with demo data in the memory of the browser.

## What changes

- NEW demo store: the example data of the pages in the browser, with changes until a page reload (SP1, SP2).
- NEW data functions of the search requests. A later back change replaces their bodies only (SP3).
- The page `/search-requests` shows the list, the limit and the buttons (SP5, SP6).
- The pages `/search-requests/new` and `/search-requests/[id]` show one form with checks of each field (SP7, SP8).
- NEW component that asks a second time before a delete (SP9).

## Impact

| Area              | Items                                                                                                                                                                                                                                                         |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints         | No change                                                                                                                                                                                                                                                     |
| Pages             | `/search-requests`, `/search-requests/new`, `/search-requests/[id]`                                                                                                                                                                                           |
| Files (front app) | NEW `apps/front/src/lib/demo/` (`demo-store.ts`, `demo-data.ts`, `demo-error.ts`), NEW `apps/front/src/features/search-requests/`, NEW `apps/front/src/components/confirm-button.tsx`, NEW `apps/front/src/components/form-field.tsx`, the 3 `page.tsx` files |
| Tests             | NEW specs next to the new files                                                                                                                                                                                                                               |
| Docs              | `openspec/project.md` §3                                                                                                                                                                                                                                      |
| Database          | No change                                                                                                                                                                                                                                                     |
| Front app         | The customer can manage the search requests in the demo mode                                                                                                                                                                                                  |

## Validation

- [x] 1. Requirements and scenarios — 7 ADDED requirements with 23 scenarios in 2 deltas (`front-demo-data` 2/6, `search-request-pages` 5/17). Each scenario has WHEN and THEN.
- [x] 2. Names exist — `ApiError`, `ErrorBlock`, `getErrorMessage()`, `wait()` and `collapseSpaces()` exist. The 3 pages come with change `261222-0652`. The new files are marked NEW.
- [x] 3. No conflict — all requirements are ADDED, with names that no other delta and no spec has.
- [x] 4. Decisions — SP1–SP10 are each in one or more requirements or tasks.
- [x] 5. Tests — the unit tests check all scenarios.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. New terms: Demo store, Data function, Search request.
- [x] 8. Description — a feature explanation with no history of the work.
- [x] 9. Change ID — `261222-0653` is the only folder with this ID.
- [x] 10. Diagrams — No diagram.
- [x] 11. Security scenarios — No session has a scenario in change `261222-0652` for each page. Wrong input and an unknown ID have scenarios here. The change adds no endpoint and no Server Action, so the back change adds the cases "other user" and "cross-site request".
- [x] 12. Helpers — `wait()` and `collapseSpaces()` are in use. No new helper.
