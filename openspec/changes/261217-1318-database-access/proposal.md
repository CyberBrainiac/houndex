# 261217-1318 — Database access with Prisma

Status: Implemented
Type: Feature
Depends on: none
Decisions: DB1–DB11 (`design.md` §1)

## Description

The back app and the worker can read and write PostgreSQL through one Prisma client. The developer changes the tables with Prisma migrations and can roll each migration back.
Today the back app has no database, so no feature can keep data, for example vacancies or search requests.

## What changes

- The back app gets Prisma 7 with the PostgreSQL driver adapter, at exact versions (DB1).
- NEW `apps/back/prisma.config.ts` and `apps/back/prisma/schema.prisma`. The client is generated into `apps/back/src/generated/prisma` and is not in Git (DB2, DB3).
- `parseEnv()` requires `DATABASE_URL` and accepts `DATABASE_POOL_MAX` (DB4).
- NEW global `DatabaseModule` with `PrismaService`: a pool with a size limit, a connect timeout, an idle timeout and a statement timeout (DB5).
- The back app starts with no database connection. The first query connects (DB6).
- `PrismaService` closes the pool in `onApplicationShutdown()` (DB7).
- Each migration has `migration.sql` (up) and `down.sql` (rollback). README §8 item 6 tells this rule (DB8).
- NEW back scripts `db:generate`, `db:migrate`, `db:deploy`, `test:db`. NEW Vitest config for the database tests (DB9).
- The developer runs PostgreSQL 18 natively on the PC. NEW `scripts/dev-db/create-databases.sql` makes the databases `houndex` and `houndex_test` with the built-in locale `C.UTF-8`. CI starts `postgres:18` as a service with the same locale (DB10).
- The back image gets a NEW build target `migrate` that runs `prisma migrate deploy` (DB11).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Endpoints | No change                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Files     | `apps/back/package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, NEW `apps/back/prisma.config.ts`, NEW `apps/back/prisma/schema.prisma`, `apps/back/src/common/config/env.ts`, NEW `apps/back/src/common/database/database.module.ts`, NEW `apps/back/src/common/database/prisma.service.ts`, `apps/back/src/app.module.ts`, `apps/back/.env.example`, `.gitignore`, `apps/back/.oxlintrc.json`, `apps/back/Dockerfile`, `.dockerignore` |
| Tests     | `apps/back/src/common/config/env.spec.ts`, NEW `apps/back/src/common/database/prisma.service.spec.ts`, NEW `apps/back/test/database.e2e-spec.ts`, NEW `apps/back/test/database.db-spec.ts`, NEW `apps/back/vitest.config.db.ts`, NEW `apps/back/test/helpers/require-database.ts`, `apps/back/vitest.config.ts`, `apps/back/vitest.config.e2e.ts`, `scripts/docker/smoke.test.mjs`                                                         |
| CI        | `.github/workflows/ci.yml`: PostgreSQL service, `db:deploy`, `test:db`                                                                                                                                                                                                                                                                                                                                                                     |
| Dev tools | NEW `scripts/dev-db/create-databases.sql`                                                                                                                                                                                                                                                                                                                                                                                                  |
| Docs      | `openspec/project.md` §2, §3, §4, §8, `openspec/README.md` §8 item 6 and §10, README "Database", `CLAUDE.md`, `docs/security.md` SEC-06.4 (`allowBuilds` of pnpm 12)                                                                                                                                                                                                                                                                       |
| Database  | No table. Prisma makes its table `_prisma_migrations` at the first `migrate deploy`                                                                                                                                                                                                                                                                                                                                                        |
| Front app | No change                                                                                                                                                                                                                                                                                                                                                                                                                                  |

## Validation

- [x] 1. Requirements and scenarios — capability `database` (NEW): 6 ADDED requirements, 9 scenarios. Capability `back-config`: 2 ADDED and 4 MODIFIED requirements. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `parseEnv()`, `EnvError`, `app.module.ts`, the Vitest configs, `smoke.test.mjs`, `ci.yml` and the Dockerfile exist. `DatabaseModule`, `PrismaService`, `prisma.config.ts`, `schema.prisma`, `vitest.config.db.ts`, `database.db-spec.ts`, `scripts/dev-db/create-databases.sql`, the target `migrate` and the scripts `db:*`, `test:db` are marked NEW.
- [x] 3. No conflict — no open change. Change `261217-1319` uses `PrismaService` and `DATABASE_URL` and modifies no requirement of this change.
- [x] 4. Decisions — DB1–DB3, DB9, DB11: tasks. DB10: "Database locale". DB4: "Database URL variable", "Pool size variable" and the 4 MODIFIED requirements. DB5: "Pool settings", "Statement timeout". DB6: "Start with no database". DB7: "Pool closes at the stop". DB8: README task.
- [x] 5. Tests — unit tests check the env and pool scenarios. The e2e test checks "Start with no database". The database test (`test:db`) checks "Query through the client", "Statement timeout" and "Database locale". No `(journey)` mark.
- [x] 6. Migration — none in this change: it adds no table. DB8 sets the rule for the next changes. The rollback of `design.md` §2 was checked with a test model: `prisma migrate resolve --rolled-back` accepts only a failed migration, so `down.sql` also deletes the record of the migration (DB8, edited at step 5).
- [x] 7. Writing rules — no banned word, active voice, present tense. New terms "Database client", "Migration" and "Database test" are in the glossary task.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261217-1318` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — not necessary: no endpoint, Server Action or page. The env scenarios cover SEC-07.3.
- [x] 12. Helpers — no helper fits. The change adds no helper.
