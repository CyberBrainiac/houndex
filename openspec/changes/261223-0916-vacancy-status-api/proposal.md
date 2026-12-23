# 261223-0916 — Vacancy status tables and API

Status: Implemented
Type: Feature
Depends on: 261223-0911 (`app_user`), 261223-0914 (search request links)
Decisions: VS1–VS7 (`design.md` §1)

## Description

A customer can give a status to a vacancy, for example `applied` or `hr_interview`. The system keeps the current status and each earlier status with its time.
Today a status exists only in the demo data of the browser.

## What changes

- NEW table `user_vacancy`: the current status of a vacancy for one customer (VS1–VS3).
- NEW table `user_vacancy_event`: each change of a status (VS4).
- NEW endpoint `PUT /vacancies/:id/status` (VS5, VS6).
- The deletion of the data of a site also deletes the statuses of the deleted vacancies (VS7).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                                                     |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | NEW `PUT /vacancies/:id/status` (session)                                                                                                                                                                                                                                                                                 |
| Files     | `apps/back/prisma/schema.prisma`, NEW `apps/back/src/user-vacancy/` (`user-vacancy.module.ts`, `user-vacancy.controller.ts`, `user-vacancy.service.ts`, `vacancy-access.ts`, `dto/set-vacancy-status.dto.ts`), `apps/back/src/app.module.ts`, NEW `packages/shared/src/vacancy-status.ts`, `packages/shared/src/index.ts` |
| Tests     | NEW `apps/back/test/user-vacancy.db-spec.ts`, `apps/back/test/delete-site-data.db-spec.ts`                                                                                                                                                                                                                                |
| Docs      | `openspec/project.md` §3, `openspec/README.md` §10, `docs/user-data-architecture.md`, `docs/scraper-architecture.md` §2 (the stop procedure of DOU), §5.3 and §6.3 (the closing check comes later)                                                                                                                        |
| Database  | NEW enum `UserVacancyStatus`; NEW tables `user_vacancy`, `user_vacancy_event`                                                                                                                                                                                                                                             |
| Front app | No change. A later change replaces the body of `setVacancyStatus()`.                                                                                                                                                                                                                                                      |

## Validation

- [x] 1. Requirements and scenarios — capability `user-vacancy` (NEW): 3 ADDED requirements, 12 scenarios. `dou-adapter`: 1 MODIFIED, 3 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `deleteSiteData()`, `vacancy` and `posting_match` exist. The links come from change `261223-0914`. The tables, the route and the lists are marked NEW.
- [x] 3. No conflict — change `261223-0913` modifies another requirement of `dou-adapter`.
- [x] 4. Decisions — VS1–VS5: "Set the status of a vacancy". VS6: "Access to a vacancy". VS7: "Status does not block the deletion".
- [x] 5. Tests — database tests with supertest. No `(journey)` mark.
- [x] 6. Migration — one migration with `migration.sql` and `down.sql`.
- [x] 7. Writing rules — no banned word, active voice, present tense. The new terms are in the glossary task.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261223-0916` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — SEC-01.1, SEC-01.2, SEC-01.3, SEC-01.12 and SEC-02.1 have scenarios.
- [x] 12. Helpers — no new helper.
