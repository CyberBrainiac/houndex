# 261223-1516 — Search progress on the feed

Status: Implemented
Type: Feature, bug fix
Depends on: 261223-1515 (the feed on the real API)
Decisions: PG1–PG9 (`design.md` §1)

## Description

A customer who saves a search request sees on the feed that Houndex searches the sites now. The new vacancies show with no page reload. When a site refuses the search, the feed tells it.

| #   | Actual behavior                                                                                                                                                   | Expected behavior                                        | Risk   |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ------ |
| 1   | A customer saves a search request and opens the feed. The page shows `No vacancies yet. Houndex searches at 10:00 and 18:00 Kyiv time.`, but the search runs now. | The page shows that the search runs.                     | High   |
| 2   | The worker saves the vacancies after some seconds. The feed stays empty until a page reload.                                                                      | The feed shows the vacancies after the search.           | High   |
| 3   | A site blocks the scraper. The customer sees fewer vacancies and no reason.                                                                                       | The feed names the site and the time of the next search. | Medium |

## What changes

- NEW endpoint `GET /search-progress`: the state of the search on each site for the session user (PG1–PG5).
- The feed shows the progress and loads the vacancies again after each done search (PG6, PG7).
- The feed names a site whose last search did not work (PG8).

## Impact

| Area              | Items                                                                                                                                                                                                                                                                          |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Endpoints         | NEW `GET /search-progress` (session)                                                                                                                                                                                                                                           |
| Files (back app)  | NEW `apps/back/src/search-progress/` (`search-progress.module.ts`, `search-progress.controller.ts`, `search-progress.service.ts`), NEW `apps/back/src/site-query/fresh-site-query.ts`, `apps/back/src/search-request/search-request.service.ts`, `apps/back/src/app.module.ts` |
| Files (shared)    | NEW `packages/shared/src/search-progress.ts`, `packages/shared/src/index.ts`                                                                                                                                                                                                   |
| Files (front app) | NEW `apps/front/src/features/search-progress/` (`search-progress.api.ts`, `search-progress.tsx`, `use-search-progress.ts`), `apps/front/src/features/vacancies/vacancy-feed.tsx`                                                                                               |
| Tests             | NEW `apps/back/test/search-progress.db-spec.ts`, NEW `apps/front/src/features/search-progress/search-progress.spec.tsx`, `vacancy-feed.spec.tsx`, `apps/front/src/test/mock-back-app.ts`                                                                                       |
| Docs              | `docs/user-data-architecture.md` §5, `openspec/project.md` §1, §3, `openspec/README.md` §10                                                                                                                                                                                    |
| Database          | No change                                                                                                                                                                                                                                                                      |

## Validation

- [x] 1. Requirements and scenarios — `search-progress` (NEW): 3 ADDED requirements, 12 scenarios. `vacancy-pages`: 1 ADDED, 1 MODIFIED, 10 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `QueueSender.hasOpenJobs()`, `SearchRequestService`, `siteQueueName()` and `last_scraped_at` exist. The other names are marked NEW.
- [x] 3. No conflict — no other open change modifies "Empty feed".
- [x] 4. Decisions — PG1, PG2: "State of the search on each site". PG3: "Fresh data is done with no new search", "Old data is not done". PG4: "Search that ends during the request is done". PG5: "Fresh data is done with no new search" and `design.md` §2. PG6, PG7: "Search progress on the feed". PG8: "Site with a failed search". PG9: "Progress does not load".
- [x] 5. Tests — database tests with supertest, and unit tests with fake timers. No `(journey)` mark.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. The new terms are in the glossary task.
- [x] 8. Description — a feature explanation and a bug table, with no history of the work.
- [x] 9. Change ID — `261223-1516` is the only folder with this ID.
- [x] 10. Diagrams — 1 flowchart: one start, `yes` first, each path ends at a terminal.
- [x] 11. Security scenarios — SEC-01.1 and SEC-01.3 have scenarios. The endpoint has no input and changes no data.
- [x] 12. Helpers — no helper fits. `isFreshSiteQuery()` knows the site queries, so it is not a helper.
