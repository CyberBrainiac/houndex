# 261217-1324 — Shared site queries

Status: Implemented
Type: Feature
Depends on: 261217-1318 (`PrismaService`, migrations)
Decisions: SQ1–SQ8 (`design.md` §1)

## Description

The system keeps each search of one site as a site query: one site, one keyword and the filters of that site. Equal site queries of different users are stored once, so the scraper runs each of them one time in a cycle (MVP-13).
Today nothing tells the scraper what to search. Before the search requests of users exist (MVP-07), the developer pins test site queries with a seed script.

## What changes

- NEW table `site_query` and NEW enum `Site` (`djinni`, `dou`, `happymonday`) (SQ1, SQ2).
- NEW `SiteQueryService.normalize()`: the keyword and the filter values in lower case with single spaces, the filters in a fixed order (SQ3, SQ4).
- NEW `SiteQueryService.findOrCreate()`: one row for each hash of the normalized fields; a second call gives the same row (SQ5).
- NEW `SiteQueryService.listActive(site)`: the site queries that the scraper must run. In this change a site query is active when it is pinned (SQ6).
- NEW seed script `seedSiteQueries()` with the pinned test site queries, and NEW back script `db:seed` (SQ7).
- NEW helper `collapseSpaces(text)` in `@repo/shared` (SQ8).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Files     | `apps/back/prisma/schema.prisma`, NEW migration `apps/back/prisma/migrations/<timestamp>_site_query/` (`migration.sql`, `down.sql`), `apps/back/prisma.config.ts`, `apps/back/package.json` (`db:seed`), NEW `apps/back/src/seed.ts`, NEW `apps/back/src/site-query/` (`site-query.module.ts`, `site-query.service.ts`, `site-query.types.ts`, `site-query.seed.ts`), `apps/back/src/app.module.ts`, `apps/back/src/worker.module.ts`, NEW `packages/shared/src/utils/string.ts`, `packages/shared/src/index.ts` |
| Tests     | NEW `apps/back/src/site-query/site-query.service.spec.ts`, NEW `apps/back/test/site-query.db-spec.ts`, NEW `packages/shared/src/utils/string.spec.ts`                                                                                                                                                                                                                                                                                                                                                            |
| Docs      | `docs/general-utility.md` §4.1, `openspec/project.md` §3, §8, `openspec/README.md` §10, `docs/scraper-architecture.md` §6.1, `README.md` "Database"                                                                                                                                                                                                                                                                                                                                                              |
| Database  | NEW enum `Site`, NEW table `site_query` with a unique index on `hash`                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Front app | No change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |

## Validation

- [x] 1. Requirements and scenarios — capability `site-query` (NEW): 5 ADDED requirements, 11 scenarios. Capability `shared-helpers`: 1 ADDED requirement, 2 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `PrismaService`, `prisma.config.ts` and `schema.prisma` come from change `261217-1318`. The table, the enum, the module, the service, the seed files, the script `db:seed` and `collapseSpaces()` are marked NEW. Step 4 moved the seed from `apps/back/prisma/seed.ts` to `apps/back/src/` (SQ7): Node.js cannot run the TypeScript of the app, and the repository has no TypeScript runner.
- [x] 3. No conflict — change `261217-1325` reads `listActive()` and writes `last_scraped_at`; it modifies no requirement of this change.
- [x] 4. Decisions — SQ1, SQ2: "Site query hash" and the migration task. SQ3, SQ4: "Normalized site query". SQ5: "One row for equal site queries". SQ6: "Active site queries". SQ7: "Pinned test site queries". SQ8: "Collapse spaces".
- [x] 5. Tests — unit tests check the normalization and the hash. The database tests check the unique hash, the parallel calls and the seed. No `(journey)` mark.
- [x] 6. Migration — one migration with `migration.sql` and `down.sql` (rule of change `261217-1318`, DB8).
- [x] 7. Writing rules — no banned word, active voice, present tense. The new terms "Site query", "Pinned site query", "Active site query" are in the glossary task.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261217-1324` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — not necessary: no endpoint, Server Action or page. Input limits are in "Normalized site query" for the later endpoint of MVP-07.
- [x] 12. Helpers — no listed helper fits. The change adds `collapseSpaces()` with its row.
