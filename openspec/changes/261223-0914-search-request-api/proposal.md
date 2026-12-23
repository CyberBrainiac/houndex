# 261223-0914 — Search request tables and API

Status: Implemented
Type: Feature
Depends on: 261223-0911 (`app_user`), 261223-0912 (`SiteFilterService`), 261223-0913 (`toSiteParams()`, filters in the scraper)
Decisions: SA1–SA12 (`design.md` §1)

## Description

A customer can keep 2 search requests with keywords, excluded words, a minimum salary and the filters of each site. The system divides each search request into site queries, and the scraper starts a new one at once. The system also keeps which search request used which keyword and which site keys, also after an edit.
Today the scraper runs only the test site queries of the seed.

## What changes

- NEW table `search_request` (SA1–SA3).
- NEW table `search_request_site_query`: the link between a search request and a site query, with the history (SA4–SA6).
- NEW endpoints to list, read, create, change and delete the search requests (SA7–SA9).
- A site query is active when it is pinned or when a search request uses it (SA10).
- The API sends a query job for a site query that no run scraped in the last 16 hours (SA11).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | NEW `GET /search-requests`, `POST /search-requests`, `GET /search-requests/:id`, `PUT /search-requests/:id`, `DELETE /search-requests/:id` (session)                                                                                                                                                                                                                                                                                                                                        |
| Files     | `apps/back/prisma/schema.prisma`, NEW `apps/back/src/search-request/` (`search-request.module.ts`, `search-request.controller.ts`, `search-request.service.ts`, `site-query-split.ts`, `dto/save-search-request.dto.ts`), NEW `apps/back/src/common/dto/id-param.dto.ts`, NEW `apps/back/src/scrape/scrape-request.module.ts`, `apps/back/src/site-query/site-query.service.ts`, `apps/back/src/app.module.ts`, NEW `packages/shared/src/search-request.ts`, `packages/shared/src/index.ts` |
| Tests     | NEW `apps/back/src/search-request/site-query-split.spec.ts`, NEW `apps/back/test/search-request.db-spec.ts`, `apps/back/test/site-query.db-spec.ts`                                                                                                                                                                                                                                                                                                                                         |
| Docs      | `docs/scraper-architecture.md` §1, §6.1, §6.3, `openspec/project.md` §1, §3, §4, `openspec/README.md` §10, `docs/user-data-architecture.md`                                                                                                                                                                                                                                                                                                                                                 |
| Database  | NEW tables `search_request`, `search_request_site_query` with a partial unique index                                                                                                                                                                                                                                                                                                                                                                                                        |
| Front app | No change. A later change replaces the bodies of `search-requests.api.ts`. The fields and the limits are the same.                                                                                                                                                                                                                                                                                                                                                                          |

## Validation

- [x] 1. Requirements and scenarios — capability `search-request` (NEW): 6 ADDED requirements, 26 scenarios. `site-query`: 1 MODIFIED, 3 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `SiteQueryService`, `ScrapeRequestService`, `QueueSender` and `collapseSpaces()` exist. `app_user` and `SiteFilterService` come from the changes in `Depends on`. The other names are marked NEW.
- [x] 3. No conflict — no other open change modifies "Active site queries".
- [x] 4. Decisions — SA1: "Division into site queries". SA2: "Wrong site filters are refused". SA3: "Delete a search request". SA4, SA6: "Change a search request". SA5: "Customer creates a search request". SA7: the task of `@repo/shared`. SA8: "Parallel requests do not pass the limit", "Session with no customer row creates nothing", "Parallel change and deletion leave no active link". SA9: "Change a search request". SA10: "Active site queries". SA11: "New site queries get a job", "Two customers share the site queries". SA12: the task of `ScrapeRequestModule`.
- [x] 5. Tests — a unit test of the split, and database tests with supertest and a fake `QueueSender`. No `(journey)` mark.
- [x] 6. Migration — one migration with `migration.sql` and `down.sql`. The partial index is written by hand.
- [x] 7. Writing rules — no banned word, active voice, present tense. The new terms are in the glossary task.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261223-0914` is the only folder with this ID.
- [x] 10. Diagrams — 1 flowchart: one start, one decision with `yes` first, each path ends at a terminal.
- [x] 11. Security scenarios — SEC-01.1, SEC-01.3, SEC-01.5, SEC-01.8, SEC-01.12 and SEC-02.1 have scenarios.
- [x] 12. Helpers — uses `collapseSpaces()`. `IdParamDto` is a DTO, not a helper.
