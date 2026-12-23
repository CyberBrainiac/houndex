# 261223-1518 — Check of the whole search flow

Status: Implemented
Type: Feature
Depends on: 261223-1514 (development session), 261223-1515 (front pages on the real API), 261223-1516 (search progress), 261223-1517 (saved pages)
Decisions: FL1–FL5 (`design.md` §1)

## Description

One automatic test checks the way from a saved search request to the vacancies of the feed: the API, the queue, the worker, a parser and the database. A developer checks the same way by hand on the real sites with the steps of the README.
Today each part has its own tests, and no test runs the parts together.

## What changes

- NEW database test of the whole flow with saved pages of DOU and Djinni in place of the sites (FL1–FL3).
- NEW README section "Check the search flow" with the steps and a table of the usual problems (FL4).
- The user data document gets a diagram of the whole flow (FL5).

## Impact

| Area      | Items                                                                                   |
| --------- | --------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                               |
| Files     | No change of the app code. A bug that the test finds gets its own fix in this change.   |
| Tests     | NEW `apps/back/test/search-flow.db-spec.ts`, NEW `apps/back/test/helpers/site-pages.ts` |
| Docs      | `README.md` "Running the Project", `docs/user-data-architecture.md` §4                  |
| Database  | No change                                                                               |
| Front app | No change                                                                               |

## Validation

- [x] 1. Requirements and scenarios — `search-flow` (NEW): 2 ADDED requirements, 6 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `WorkerModule`, `SAFE_FETCH`, `createTestApp()` and the 2 fixtures exist. `GET /search-progress` comes from change `261223-1516`. `sitePages()` is marked NEW.
- [x] 3. No conflict — the capability is new.
- [x] 4. Decisions — FL1, FL2, FL3: the shared data and the 6 scenarios. FL4: the task of the README and the check by hand. FL5: the task of `docs/user-data-architecture.md` §4.
- [x] 5. Tests — one database test checks all scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. No new term.
- [x] 8. Description — a feature explanation and the limit of today, with no history of the work.
- [x] 9. Change ID — `261223-1518` is the only folder with this ID.
- [x] 10. Diagrams — 1 sequence diagram.
- [x] 11. Security scenarios — the change has no new endpoint. The capabilities of the endpoints have them.
- [x] 12. Helpers — `sitePages()` is a test helper in `apps/back/test/helpers/`.
