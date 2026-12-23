# 261223-0912 — Site filter catalog

Status: Implemented
Type: Feature
Depends on: none
Decisions: SF1–SF10 (`design.md` §1)

## Description

The system keeps the search filters of each site, for example the experience filter of Djinni, as JSON in the database. An admin can change the keys of a site with one request, with no migration and no deploy. The system checks each change and keeps each old version.
Today a site query can have filters, but nothing tells which filters a site has and how the site names them.

## What changes

- NEW table `site_filter_catalog`: one row for each version of the filters of a site (SF1, SF2).
- NEW JSON shape of a filter: the stable name of Houndex and the changing key of the site (SF3).
- NEW checks of the JSON at each write and at each read (SF4–SF6).
- NEW endpoints `GET /site-filters`, `GET /admin/site-filters/:site` and `POST /admin/site-filters/:site` (SF7–SF9).
- NEW first versions for Djinni and DOU in the seed (SF10).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | NEW `GET /site-filters` (session), NEW `GET /admin/site-filters/:site` and `POST /admin/site-filters/:site` (role `admin`)                                                                                                                                                                                                                                                                                                                                                             |
| Files     | `apps/back/prisma/schema.prisma`, NEW `apps/back/src/site-filter/` (`site-filter.module.ts`, `site-filter.controller.ts`, `site-filter.service.ts`, `site-filter-rules.ts`, `site-filter.types.ts`, `site-filter.seed.ts`, `dto/create-site-filter-catalog.dto.ts`, `dto/site-param.dto.ts`), NEW `apps/back/src/common/dto/plain-text.decorator.ts`, `apps/back/src/seed.ts`, `apps/back/src/app.module.ts`, NEW `packages/shared/src/site-filter.ts`, `packages/shared/src/index.ts` |
| Tests     | NEW `apps/back/src/site-filter/site-filter-rules.spec.ts`, NEW `apps/back/test/site-filter.db-spec.ts`                                                                                                                                                                                                                                                                                                                                                                                 |
| Docs      | `openspec/project.md` §3, §4, §8, `openspec/README.md` §10, `docs/user-data-architecture.md`                                                                                                                                                                                                                                                                                                                                                                                           |
| Database  | NEW table `site_filter_catalog` with a unique index on (`site`, `version`)                                                                                                                                                                                                                                                                                                                                                                                                             |
| Front app | No change. A later change shows the filters in the form of a search request.                                                                                                                                                                                                                                                                                                                                                                                                           |

## Validation

- [x] 1. Requirements and scenarios — capability `site-filter` (NEW): 6 ADDED requirements, 21 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `Site`, `SITE_IDS`, `PageQueryDto`, `seed.ts` exist. The table, the module, the routes and the types are marked NEW.
- [x] 3. No conflict — change `261223-0913` adds a requirement to the same capability and modifies none.
- [x] 4. Decisions — SF1, SF2: "New version of a catalog". SF3, SF5, SF6: "Rules of a catalog". SF4: "Check at the read", "Wrong JSON is refused". SF7: "Filters for a search request". SF8: "Old base version is refused". SF9: "Versions of a catalog". SF10: "First catalogs".
- [x] 5. Tests — a unit test of the rules, and database tests with supertest. No `(journey)` mark.
- [x] 6. Migration — one migration with `migration.sql` and `down.sql`.
- [x] 7. Writing rules — no banned word, active voice, present tense. The new terms are in the glossary task.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261223-0912` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — SEC-01.3, SEC-01.4, SEC-01.12 and SEC-02.1 have scenarios. The catalogs have no owner, so there is no scenario for the object of another user.
- [x] 12. Helpers — no listed helper fits. No new helper: `IsPlainText()` is a decorator for the DTO classes, next to `PageQueryDto`.
