# 261222-0658 — Scrape status page

Status: Implemented
Type: Feature
Depends on: 261222-0653 (the demo store, the data functions), 261222-0654 (the date helpers), 261222-0652 (the page `/admin/scrape-status`)
Implements: 261217-1357 (`GET /admin/scrape-status`, `ScrapeStatus`)
Decisions: SS1–SS4 (`design.md` §1)

## Description

The admin sees on one page what the scraper of each site does: the state of the last run, the progress, the found vacancies and the kind of the last error. The page also shows if the last cycle is late.
The back app has this data in `GET /admin/scrape-status`, but no person can sign in to it yet. So the page shows demo data in the shape of the endpoint.

## What changes

- The page `/admin/scrape-status` shows the last cycle and a table with one row for each site (SS1, SS2).
- The page loads the data again each 30 seconds and with a button (SS3).

## Impact

| Area              | Items                                                                                                                                                                                        |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints         | No change                                                                                                                                                                                    |
| Pages             | `/admin/scrape-status`                                                                                                                                                                       |
| Files (front app) | NEW `apps/front/src/features/scrape-status/`, `apps/front/src/lib/demo/demo-data.ts`, `apps/front/src/lib/demo/demo-store.ts`, `apps/front/src/app/(protected)/admin/scrape-status/page.tsx` |
| Tests             | NEW `scrape-status-view.spec.tsx`                                                                                                                                                            |
| Docs              | No change                                                                                                                                                                                    |
| Database          | No change                                                                                                                                                                                    |
| Front app         | The admin reads the state of the scraper                                                                                                                                                     |

## Validation

- [x] 1. Requirements and scenarios — 2 ADDED requirements with 6 scenarios in 1 delta (`admin-pages`). Each scenario has WHEN and THEN.
- [x] 2. Names exist — `ScrapeStatus` and `GET /admin/scrape-status` exist (change `261217-1357`). The new files are marked NEW.
- [x] 3. No conflict — all requirements are ADDED, with names that no other delta and no spec has.
- [x] 4. Decisions — SS1–SS4 are each in one or more requirements or tasks.
- [x] 5. Tests — the unit tests check all scenarios.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. No new term.
- [x] 8. Description — a feature explanation with no history of the work.
- [x] 9. Change ID — `261222-0658` is the only folder with this ID.
- [x] 10. Diagrams — No diagram.
- [x] 11. Security scenarios — No session and a customer on the page have scenarios in change `261222-0652`. The page takes no input and changes nothing.
- [x] 12. Helpers — The date helpers of change `261222-0654` are in use. No new helper.
