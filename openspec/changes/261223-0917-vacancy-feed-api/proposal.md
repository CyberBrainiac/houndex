# 261223-0917 — Vacancy feed API

Status: Implemented
Type: Feature
Depends on: 261223-0914 (search request links), 261223-0915 (`monthlySalaryUsdSql()`), 261223-0916 (`user_vacancy`, `vacancyAccessSql()`)
Decisions: VA1–VA9 (`design.md` §1)

## Description

A customer can read the vacancies that the search requests found, open one vacancy and read the list of the applications. Each vacancy tells which search request, keyword and site filters found it.
Today the scraper saves the vacancies, but no endpoint gives them to the front app.

## What changes

- NEW endpoint `GET /vacancies`: the feed with filters and pages (VA1–VA5).
- NEW endpoint `GET /vacancies/:id`: all data of one vacancy with `foundBy` (VA6, VA7).
- NEW endpoint `GET /applications`: the vacancies with a status of an application (VA8).
- NEW types `Vacancy`, `VacancyDetails` and `VacancyPage` in `@repo/shared` (VA9).
- The `skip` of each list has a maximum (VA5).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | NEW `GET /vacancies`, `GET /vacancies/:id`, `GET /applications` (session)                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Files     | NEW `apps/back/src/vacancy-feed/` (`vacancy-feed.module.ts`, `vacancy-feed.controller.ts`, `vacancy-feed.service.ts`, `feed-sql.ts`, `vacancy-view.ts`, `dto/feed-query.dto.ts`), `apps/back/src/app.module.ts`, `apps/back/src/user-vacancy/vacancy-access.ts`, `apps/back/src/user-vacancy/user-vacancy.service.ts`, `apps/back/src/site-query/site-query.service.ts`, `apps/back/src/common/dto/page-query.dto.ts`, NEW `packages/shared/src/vacancy.ts`, `packages/shared/src/index.ts` |
| Tests     | NEW `apps/back/src/vacancy-feed/vacancy-view.spec.ts`, NEW `apps/back/test/vacancy-feed.db-spec.ts`, `apps/back/test/input-validation.e2e-spec.ts`                                                                                                                                                                                                                                                                                                                                          |
| Docs      | `docs/scraper-architecture.md` §6.3, `openspec/project.md` §3, `openspec/README.md` §10, `docs/user-data-architecture.md`                                                                                                                                                                                                                                                                                                                                                                   |
| Database  | No change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Front app | No change. A later change replaces the bodies of `vacancies.api.ts` and moves the types to `@repo/shared`.                                                                                                                                                                                                                                                                                                                                                                                  |

## Validation

- [x] 1. Requirements and scenarios — capability `vacancy-feed` (NEW): 6 ADDED requirements, 29 scenarios. `input-validation`: 1 MODIFIED, 3 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `PageQueryDto`, `freshPostingSql()` exist. `normalizeText()` is the new name of `clean()` in `site-query.service.ts`. `monthlySalaryUsdSql()`, `vacancyAccessSql()` and the lists of the statuses come from the changes in `Depends on`. The other names are marked NEW.
- [x] 3. No conflict — `GET /vacancies/:id` and `PUT /vacancies/:id/status` (change `261223-0916`) are different routes.
- [x] 4. Decisions — VA1–VA3: "Feed of a customer". VA4: "Filters of the feed". VA5: "Pages of the lists". VA6: "Main posting of a vacancy". VA7: "Data of one vacancy". VA8: "Applications of a customer". VA9: "List has no private fields".
- [x] 5. Tests — a unit test of the main posting, and database tests with supertest. No `(journey)` mark.
- [x] 6. Migration — none.
- [x] 7. Writing rules — no banned word, active voice, present tense. The new terms are in the glossary task.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261223-0917` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — SEC-01.1, SEC-01.3, SEC-02.1, SEC-02.4 and SEC-03.3 have scenarios. No route changes data, so there is no cross-site scenario.
- [x] 12. Helpers — no new helper.
