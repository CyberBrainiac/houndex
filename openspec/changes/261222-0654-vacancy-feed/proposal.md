# 261222-0654 — Vacancy feed page

Status: Implemented
Type: Feature
Depends on: 261222-0653 (the demo store, the data functions, the search requests)
Decisions: VF1–VF9 (`design.md` §1)

## Description

A customer sees in one list the vacancies of all sites that fit the search requests, with the newest first. The customer can filter the list by the status, the minimum salary and the keyword, and open the original vacancy on its site.
The back app has no endpoint of the feed yet, so the page works with demo data.

## What changes

- The page `/vacancies` shows the cards of the vacancies, the number of results and the pages of the list (VF1, VF5).
- The filters and the page number are in the address. A link or the button "Back" of the browser gives the same list again (VF2, VF3).
- The feed hides the closed vacancies and the vacancies with the status "Not interested" (VF4).
- Each card has a link to the original vacancy on each site (VF7).
- NEW helpers that show a date in Kyiv time (VF8).

## Impact

| Area              | Items                                                                                                                                                                                                          |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints         | No change                                                                                                                                                                                                      |
| Pages             | `/vacancies`                                                                                                                                                                                                   |
| Files (front app) | NEW `apps/front/src/features/vacancies/`, `apps/front/src/lib/demo/demo-data.ts`, `apps/front/src/lib/demo/demo-store.ts`, `apps/front/src/lib/routes.ts`, `apps/front/src/app/(protected)/vacancies/page.tsx` |
| Files (shared)    | `packages/shared/src/utils/date.ts`, `packages/shared/src/index.ts`                                                                                                                                            |
| Tests             | NEW specs next to the new files, `packages/shared/src/utils/date.spec.ts`, NEW `apps/front/journey/vacancies.journey.ts`                                                                                       |
| Docs              | `docs/general-utility.md` §4.3                                                                                                                                                                                 |
| Database          | No change                                                                                                                                                                                                      |
| Front app         | The customer reads and filters the demo vacancies                                                                                                                                                              |

## Validation

- [x] 1. Requirements and scenarios — 9 ADDED requirements with 25 scenarios in 2 deltas (`vacancy-pages` 8/23, `shared-helpers` 1/2). Each scenario has WHEN and THEN.
- [x] 2. Names exist — `safeHttpUrl()`, `SalaryCurrency`, `PageQueryDto` and `date.ts` exist. `next/form` is a part of Next.js 16. The new files are marked NEW.
- [x] 3. No conflict — all requirements are ADDED, with names that no other delta and no spec has.
- [x] 4. Decisions — VF1–VF9 are each in one or more requirements or tasks.
- [x] 5. Tests — the unit tests check 24 scenarios, and 1 scenario has the `(journey)` mark.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. New terms: Feed, Vacancy status, Closed vacancy.
- [x] 8. Description — a feature explanation with no history of the work.
- [x] 9. Change ID — `261222-0654` is the only folder with this ID.
- [x] 10. Diagrams — No diagram.
- [x] 11. Security scenarios — No session, wrong filters and an unsafe URL have scenarios. The change adds no endpoint, so the back change adds the case "other user".
- [x] 12. Helpers — `safeHttpUrl()` is in use. NEW helpers `formatKyivDate()` and `formatKyivDateTime()` with a task for their rows.
