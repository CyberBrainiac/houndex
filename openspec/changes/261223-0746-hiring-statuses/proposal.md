# 261223-0746 — Hiring stage statuses

Status: Implemented
Type: Feature
Depends on: none
Decisions: HS1–HS4 (`design.md` §1)

## Description

A customer marks the exact hiring stage of an application: HR interview, test task, tech interview, C level interview or offer. The applications page groups the applications by these stages, and the feed filters by them.
Today the one status `Interview` covers all stages between the application and the answer of the company.

## What changes

- The customer can set 5 new statuses: `HR interview`, `Test task`, `Tech interview`, `C level interview` and `Offer` (HS1).
- The status `Interview` goes away. `HR interview` takes its place (HS2).
- The filter of the feed and the status control show the statuses in the order of the hiring process (HS1).
- The page `/applications` has one section for each stage, with the latest stage first (HS3, HS4).

## Impact

| Area              | Items                                                                                                                                                                            |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints         | No change                                                                                                                                                                        |
| Pages             | `/vacancies`, `/vacancies/[id]`, `/applications`                                                                                                                                 |
| Files (front app) | `vacancy.ts`, `vacancies.api.ts` and `application-list.tsx` in `apps/front/src/features/vacancies/`, `apps/front/src/lib/demo/demo-vacancies.ts`                                 |
| Tests             | `status-control.spec.tsx`, `feed-filter-form.spec.tsx`, `vacancy-feed.spec.tsx`, `vacancies.api.spec.ts`, `application-list.spec.tsx`, `apps/front/journey/vacancies.journey.ts` |
| Docs              | The glossary of `openspec/README.md` §10                                                                                                                                         |
| Database          | No change. No table holds the statuses.                                                                                                                                          |
| Front app         | A saved address with `status=interview` opens the feed with no status filter                                                                                                     |

## Validation

- [x] 1. Requirements and scenarios — 6 MODIFIED requirements in 1 delta (`vacancy-pages`), with 3 new scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — all files, functions and routes exist in the code. Nothing is NEW.
- [x] 3. No conflict — no other open change.
- [x] 4. Decisions — HS1–HS4 are each in one or more requirements.
- [x] 5. Tests — the unit tests check all scenarios, except the 2 scenarios with the `(journey)` mark.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. The meanings of 2 glossary terms change (task in `tasks.md` §2).
- [x] 8. Description — a feature explanation with no history of the work.
- [x] 9. Change ID — `261223-0746` is the only folder with this ID.
- [x] 10. Diagrams — No diagram.
- [x] 11. Security scenarios — no new endpoint, page or input. The scenario "Wrong values are ignored" covers an unknown status in the address.
- [x] 12. Helpers — No new helper.
