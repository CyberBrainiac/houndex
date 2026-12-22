# 261222-0655 — Vacancy page and statuses

Status: Implemented
Type: Feature
Depends on: 261222-0654 (the type `Vacancy`, the feed, the demo vacancies)
Decisions: VP1–VP7 (`design.md` §1)

## Description

A customer opens a vacancy and reads its full text, the salary, the HR contact and the links to the sites. The customer sets a status, for example "Applied" or "Not interested". The first visit sets the status "Viewed".
In the feed, one button hides a vacancy that the customer does not want.

## What changes

- The page `/vacancies/[id]` shows all data of one vacancy (VP1, VP2).
- The first visit of a new vacancy sets the status "Viewed" (VP3).
- NEW control that changes the status at once (VP4, VP5).
- Each card of the feed gets the button "Not interested" (VP6).

## Impact

| Area              | Items                                                                                                                                                                                                                                                                                                                      |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints         | No change                                                                                                                                                                                                                                                                                                                  |
| Pages             | `/vacancies/[id]`, `/vacancies`                                                                                                                                                                                                                                                                                            |
| Files (front app) | NEW `vacancy-details.tsx`, `status-control.tsx`, `use-set-status.ts` and `not-interested-button.tsx` in `apps/front/src/features/vacancies/`; `vacancy.ts`, `vacancies.api.ts` and `vacancy-card.tsx` in the same folder; `apps/front/src/lib/demo/demo-data.ts`, `apps/front/src/app/(protected)/vacancies/[id]/page.tsx` |
| Tests             | NEW specs next to the new files, `vacancies.api.spec.ts`, `vacancy-card.spec.tsx`, `apps/front/journey/vacancies.journey.ts`                                                                                                                                                                                               |
| Docs              | No change                                                                                                                                                                                                                                                                                                                  |
| Database          | No change                                                                                                                                                                                                                                                                                                                  |
| Front app         | The customer reads a vacancy and tracks the application                                                                                                                                                                                                                                                                    |

## Validation

- [x] 1. Requirements and scenarios — 5 ADDED requirements with 15 scenarios in 1 delta (`vacancy-pages`). Each scenario has WHEN and THEN.
- [x] 2. Names exist — `vacancies.api.ts`, `vacancy-card.tsx` and the demo vacancies come with change `261222-0654`. The new files are marked NEW.
- [x] 3. No conflict — all requirements are ADDED, with names that no other delta and no spec has.
- [x] 4. Decisions — VP1–VP7 are each in one or more requirements or tasks.
- [x] 5. Tests — the unit tests check 14 scenarios, and 1 scenario has the `(journey)` mark.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. No new term.
- [x] 8. Description — a feature explanation with no history of the work.
- [x] 9. Change ID — `261222-0655` is the only folder with this ID.
- [x] 10. Diagrams — One state diagram in `design.md` §2.
- [x] 11. Security scenarios — An unknown vacancy and HTML in a description have scenarios. No session and a wrong ID have scenarios in change `261222-0652`. The change adds no endpoint, so the back change adds the cases "other user" and "cross-site request".
- [x] 12. Helpers — The helpers of change `261222-0654` are in use. No new helper.
