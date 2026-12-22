# 261222-0656 — Applications page

Status: Implemented
Type: Feature
Depends on: 261222-0655 (`StatusControl`, `useSetStatus()`, the statuses)
Decisions: AP1–AP4 (`design.md` §1)

## Description

A customer sees all applications on one page, in three groups: applied, interview and rejected. A closed vacancy leaves the feed but stays on this page, so the customer does not lose the history of an application.

## What changes

- The page `/applications` shows the vacancies with the status `applied`, `interview` or `rejected` (AP1, AP2).
- A status change on the page moves the vacancy to its new group (AP3).
- A closed vacancy has a mark (AP4).

## Impact

| Area              | Items                                                                                                                                                                      |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints         | No change                                                                                                                                                                  |
| Pages             | `/applications`                                                                                                                                                            |
| Files (front app) | NEW `apps/front/src/features/vacancies/application-list.tsx`, `apps/front/src/features/vacancies/vacancies.api.ts`, `apps/front/src/app/(protected)/applications/page.tsx` |
| Tests             | NEW `application-list.spec.tsx`, `vacancies.api.spec.ts`                                                                                                                   |
| Docs              | No change                                                                                                                                                                  |
| Database          | No change                                                                                                                                                                  |
| Front app         | The customer tracks the applications                                                                                                                                       |

## Validation

- [x] 1. Requirements and scenarios — 2 ADDED requirements with 6 scenarios in 1 delta (`vacancy-pages`). Each scenario has WHEN and THEN.
- [x] 2. Names exist — `StatusControl` and `useSetStatus()` come with change `261222-0655`. The new file is marked NEW.
- [x] 3. No conflict — all requirements are ADDED, with names that no other delta and no spec has.
- [x] 4. Decisions — AP1–AP4 are each in one or more requirements or tasks.
- [x] 5. Tests — the unit tests check all scenarios.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. New term: Application.
- [x] 8. Description — a feature explanation with no history of the work.
- [x] 9. Change ID — `261222-0656` is the only folder with this ID.
- [x] 10. Diagrams — No diagram.
- [x] 11. Security scenarios — No session has a scenario in change `261222-0652`. The change adds no endpoint and takes no input.
- [x] 12. Helpers — No new helper.
