# Tasks — 261217-1318 Database access with Prisma

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/back/src/common/config/env.spec.ts` — the ADDED requirements "Database URL variable" and "Pool size variable", and the MODIFIED scenarios with `base`.
- [x] `apps/back/vitest.config.ts`, `apps/back/vitest.config.e2e.ts` — `test.env.DATABASE_URL = 'postgresql://test:test@127.0.0.1:1/test'` (DB4).
- [x] NEW `apps/back/src/common/database/prisma.service.spec.ts` — "Pool settings", "Statement timeout" (scenario "Pool sets the statement timeout"), "Pool closes at the stop" (scenario "Stop closes the pool").
- [x] `apps/back/test/database.e2e-spec.ts` (NEW) — "Start with no database" and the scenario "Pool closes after the running request". Use `ProbeController` and `createTestApp()`.
- [x] NEW `apps/back/vitest.config.db.ts` — include `test/**/*.db-spec.ts`, the same `execArgv` and alias as the other configs. A setup file throws when `DATABASE_URL` is missing (DB9).
- [x] NEW `apps/back/test/database.db-spec.ts` — "Query through the client", "Database locale" and the scenario "Session has the statement timeout".
- [x] `apps/back/package.json` — script `test:db`: `vitest run --config ./vitest.config.db.ts`.

Run `pnpm --filter back test env prisma.service`, `pnpm --filter back test:e2e database` and `pnpm --filter back test:db`. Expected failures:

- The env scenarios: `parseEnv()` has no `DATABASE_URL` and no `DATABASE_POOL_MAX`.
- The `PrismaService` scenarios and the database tests: `prisma.service.ts` does not exist.

## 2. Code (step 5)

- [x] `apps/back/package.json` — `@prisma/client` and `@prisma/adapter-pg` `7.10.1` in `dependencies`, `prisma` `7.10.1` in `devDependencies`, all with no `^` (DB1). Check on npmjs.com that the three versions are the same (SEC-06.1).
- [x] `pnpm-workspace.yaml` — `allowBuilds`: allow the install script of `@prisma/engines`, ignore the script of `prisma` (DB11). Give the reason in the commit message (SEC-06.4). `overrides`: `effect` 3.22.6 under `@prisma/config`, because 3.20.0 has a high hole (GHSA-7589-6fvf-x4pw, SEC-06.6).
- [x] NEW `apps/back/prisma.config.ts` — schema, migrations path, `DATABASE_URL`, `process.loadEnvFile()` when `apps/back/.env` exists (DB2).
- [x] NEW `apps/back/prisma/schema.prisma` — `datasource db { provider = "postgresql" }` and the generator of DB3. No model yet.
- [x] `apps/back/package.json` — scripts `postinstall`, `db:generate`, `db:migrate`, `db:deploy` (DB3, DB9).
- [x] `.gitignore` — `apps/back/src/generated/`. `apps/back/.oxlintrc.json` — ignore `src/generated/**` (DB3).
- [x] `apps/back/src/common/config/env.ts` — `DATABASE_URL` and `DATABASE_POOL_MAX` with fixed messages (DB4).
- [x] `apps/back/.env.example` — `DATABASE_URL=` and `DATABASE_POOL_MAX=` with a comment each, no value (SEC-07.1).
- [x] NEW `apps/back/src/common/database/prisma.service.ts` — `PrismaService` (DB5, DB6, DB7).
- [x] NEW `apps/back/src/common/database/database.module.ts` — `@Global()` module that exports `PrismaService`.
- [x] `apps/back/src/app.module.ts` — import `DatabaseModule`.
- [x] NEW `scripts/dev-db/create-databases.sql` — the role `houndex` with a password from a `psql` variable (no password in the file, SEC-07.1), and the databases `houndex` and `houndex_test` with the built-in locale `C.UTF-8` (DB10). Run it on the PC with `psql -U postgres -v pw=<password> -f scripts/dev-db/create-databases.sql`.
- [x] `apps/back/Dockerfile` — `--ignore-scripts` in the stages `build` and `deps`, `pnpm rebuild @prisma/engines` and `db:generate` after the copy of the sources, NEW target `migrate` (DB11). `.dockerignore` — `apps/back/src/generated`.
- [x] `scripts/docker/smoke.test.mjs` — start the back image with `DATABASE_URL` to a closed port.
- [x] `.github/workflows/ci.yml` — job `checks`: service `postgres:18` with a digest, a health check and `POSTGRES_INITDB_ARGS: --locale-provider=builtin --builtin-locale=C.UTF-8`; env `DATABASE_URL` of the test database; steps `pnpm --filter back db:deploy` and `pnpm --filter back test:db` after `test:e2e` (DB10).
- [x] `openspec/README.md` §8 item 6 — the migration rule of DB8. §10 — the terms "Database client", "Migration", "Database test" with `(NEW in change 261217-1318)`.
- [x] `openspec/project.md` — §2 row "Database" (PostgreSQL 18, Prisma 7), §3 rows `apps/back/prisma/` and `apps/back/src/common/database/`, §4 row "Database access": inject `PrismaService`, §8 commands `db:*` and `test:db`, environment variables `DATABASE_URL` and `DATABASE_POOL_MAX`.
- [x] README — section "Database": install PostgreSQL 18 on the PC, run `create-databases.sql`, write `DATABASE_URL` into `apps/back/.env`, the migration procedure of `design.md` §2.
- [x] Server (only after the developer agrees): check the locale of the production database `houndex` and make it again if needed (`design.md` §4). Update `docs/server-setup.md` §5.
- [x] `CLAUDE.md` — remove "There is no database yet"; add the commands `db:migrate` and `test:db`.
- [x] At the archive (README §9): make `openspec/specs/database/spec.md`.

## 3. Checks

```bash
pnpm --filter back test
```

```bash
pnpm --filter back test:e2e
```

```bash
pnpm --filter back test:db
```

```bash
pnpm lint
```

```bash
pnpm build
```

```bash
pnpm security:check
```

```bash
pnpm audit --audit-level high
```

## 4. Results

Before the code (step 4, 2026-12-21):

- `pnpm --filter back test env prisma.service`: 5 of 15 env tests failed. `parseEnv()` has no `DATABASE_URL` and no `DATABASE_POOL_MAX`. `prisma.service.spec.ts` failed: `prisma.service.ts` does not exist.
- `pnpm --filter back test:e2e database`: failed, `prisma.service.ts` does not exist.
- `pnpm --filter back test:db` with `DATABASE_URL` of a PostgreSQL 18 test database: failed, `prisma.service.ts` does not exist.
- `pnpm --filter back test:db` with no `DATABASE_URL`: the setup file stops the run.

After the code (step 5, 2026-12-21), Node.js 26.14.0, pnpm 12.29.0, PostgreSQL 18.7 (`postgres:18` with the CI settings):

- `pnpm --filter back test`: 16 files, 142 tests passed.
- `pnpm --filter back test:e2e`: 11 files, 53 tests passed.
- `pnpm --filter back db:deploy` and `pnpm --filter back test:db`: 1 file, 3 tests passed.
- `pnpm lint`, `pnpm build`, `pnpm security:check` (0 errors), `pnpm helpers:check`, `pnpm test:scripts`: passed.
- `pnpm audit --audit-level high`: passed (1 low).
- `docker build -f apps/back/Dockerfile` (the image and the target `migrate`), `node --test scripts/docker/smoke.test.mjs` (back tests): passed. The target `migrate` ran `prisma migrate deploy` as the user `node`.
- `scripts/dev-db/create-databases.sql`: ran two times with no error; both databases have `b`, `C.UTF-8`, `UTF8`.
- The rollback of `design.md` §2 with a test model: `down.sql` dropped the table and the record, and `db:deploy` applied the migration again.

Server (2026-12-21, after the developer agreed): the production database `houndex` had the libc locale `en_US.UTF-8` and 0 tables. It was made again with `TEMPLATE template0 ENCODING 'UTF8' LOCALE_PROVIDER builtin BUILTIN_LOCALE 'C.UTF-8'`, owner `houndex`, then `REVOKE ALL ON DATABASE houndex FROM PUBLIC` to keep the old privileges. Check: `UTF8 | b | C.UTF-8 | houndex | {houndex=CTc/houndex}`. The databases `postgres`, `template0` and `template1` keep `en_US.UTF-8`.
