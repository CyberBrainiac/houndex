# 261223-1517 — Saved scraper pages

Status: Implemented
Type: Feature
Depends on: none
Decisions: PF1–PF8 (`design.md` §1)

## Description

In development, the worker saves each page that it gets from a site as a file. A developer opens the file and compares it with the saved vacancies. The file can also become a fixture of the tests.
Today the scraper keeps only the response of a block or of a layout change. A developer cannot see the page of a wrong or missing vacancy.

## What changes

- NEW optional env variable `SCRAPER_SAVE_PAGES` (PF1).
- With `SCRAPER_SAVE_PAGES=true` in development, each response of a site is one file in `apps/back/scraped-pages/` (PF2–PF5).
- Each run has a list of its pages with the URL, the status and the site query (PF4).

## Impact

| Area       | Items                                                                                                                                                                                                                                                   |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints  | No change                                                                                                                                                                                                                                               |
| Files      | NEW `apps/back/src/scrape/saved-pages.service.ts`, `apps/back/src/scrape/engine/scrape-engine.ts`, `apps/back/src/scrape/scrape.module.ts`, `apps/back/src/common/config/env.ts`, `apps/back/.env.example`, `turbo.json`, `.gitignore`, `.dockerignore` |
| Tests      | NEW `apps/back/src/scrape/saved-pages.service.spec.ts`, `scrape-engine.spec.ts`, `env.spec.ts`                                                                                                                                                          |
| Docs       | `docs/scraper-architecture.md` §8.2, `docs/security.md` §10, `openspec/project.md` §3, §8, `openspec/README.md` §10                                                                                                                                     |
| Database   | No change                                                                                                                                                                                                                                               |
| Front app  | No change                                                                                                                                                                                                                                               |
| Production | No change. The variable has no effect outside development.                                                                                                                                                                                              |

## Validation

- [x] 1. Requirements and scenarios — `scrape-engine`: 2 ADDED requirements, 7 scenarios. `back-config`: 1 ADDED, 3 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `EngineSession`, `ScrapeFetcher`, `safeFetch()`, `SafeResponse` and `isDevelopment()` exist. `SavedPagesService` and `SCRAPER_SAVE_PAGES` are marked NEW.
- [x] 3. No conflict — all requirements are ADDED, with names that no spec has.
- [x] 4. Decisions — PF1: "Saved pages variable", "Outside development saves nothing". PF2: the task of `.gitignore`. PF3, PF4, PF6: "Files of the saved pages". PF5: "Saved pages of a run". PF7: "Failed write does not stop the run". PF8: the task of `docs/scraper-architecture.md` §8.2.
- [x] 5. Tests — unit tests check all scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. The new term is in the glossary task.
- [x] 8. Description — a feature explanation and the limit of today, with no history of the work.
- [x] 9. Change ID — `261223-1517` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — SEC-07.3 and SEC-10.6 have scenarios. The change has no endpoint and no page of the app.
- [x] 12. Helpers — uses `isDevelopment()`. No new helper.
