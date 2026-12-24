# 261224-1240 — Vacancies with no salary in the feed

Status: Implemented
Type: Feature
Depends on: 261223-0917 (vacancy feed API)
Decisions: MS1–MS4 (`design.md` §1)

## Description

A customer with a minimum salary in a search request also sees the vacancies with no salary. The feed hides only the vacancies that pay less than the minimum.
Today a minimum salary hides each vacancy that gives no salary. Many vacancies give none, so the customer loses most of the results.

## What changes

- The minimum salary of a search request hides a vacancy only when its highest known salary is lower (MS1, MS2).
- A salary in a currency with no rate does not hide a vacancy (MS3).
- The filter `Minimum salary, USD` of the feed page does not change: it shows only vacancies with a known salary (MS4).

## Impact

| Area      | Items                                                                                     |
| --------- | ----------------------------------------------------------------------------------------- |
| Endpoints | `GET /vacancies`: more items for a search request with a minimum salary                   |
| Files     | `apps/back/src/vacancy-feed/feed-sql.ts`, `apps/back/src/vacancy/salary-usd.ts` (comment) |
| Tests     | `apps/back/test/vacancy-feed.db-spec.ts`, `apps/front/src/test/mock-back-app.ts`          |
| Docs      | `docs/user-data-architecture.md` §3                                                       |
| Database  | No change                                                                                 |
| Front app | No change in the code of the app. The mock back app of the tests gets the same rule.      |

## Validation

- [x] 1. Requirements and scenarios — 1 ADDED requirement with 4 scenarios and 1 MODIFIED requirement. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `GET /vacancies`, `minSalaryUsd` and the filter `minSalary` exist.
- [x] 3. No conflict — no other change is open.
- [x] 4. Decisions — MS1–MS3 are in the requirement "Minimum salary of a search request". MS4 is in the scenario "Filter by the minimum salary", which does not change.
- [x] 5. Tests — the database test checks all scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. No new term.
- [x] 8. Description — a feature explanation with no history of the work.
- [x] 9. Change ID — `261224-1240` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — no new endpoint, Server Action or page. The security scenarios of the feed stay.
- [x] 12. Helpers — the query uses `monthlySalaryUsdSql()`. No new helper.
