# Tasks — 261223-0916 Vacancy status tables and API

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/test/user-vacancy.db-spec.ts` — all requirements of `user-vacancy`. Build the app with `createTestApp({ verifier })`.
- [x] `apps/back/test/delete-site-data.db-spec.ts` — "Deletion of the data of a site".

Run `pnpm --filter back test:db user-vacancy delete-site-data`. Expected failure: the table `user_vacancy` does not exist.

## 2. Code (step 5)

- [x] `apps/back/prisma/schema.prisma` — enum `UserVacancyStatus`, models `UserVacancy`, `UserVacancyEvent` (`design.md` §2) (VS1–VS4, VS7).
- [x] Run `pnpm --filter back db:migrate --name user_vacancy`. Write `down.sql` (rule DB8 of change `261217-1318`) and check it on the test database.
- [x] NEW `packages/shared/src/vacancy-status.ts` (`design.md` §3). Export it from `packages/shared/src/index.ts`.
- [x] NEW `apps/back/src/user-vacancy/vacancy-access.ts` — `vacancyAccessSql(userId)` with `Prisma.sql` (VS6, SEC-03.1).
- [x] NEW `apps/back/src/user-vacancy/user-vacancy.service.ts` — `setStatus(userId, vacancyId, status)` in one transaction (VS4, VS5).
- [x] NEW `apps/back/src/user-vacancy/dto/set-vacancy-status.dto.ts`, `user-vacancy.controller.ts`, `user-vacancy.module.ts`. Import the module in `app.module.ts`.
- [x] `docs/scraper-architecture.md` §2 — the stop procedure of DOU also deletes the statuses. §5.3, §6.3 — a later change adds the closing check.
- [x] `openspec/project.md` §3 — row `apps/back/src/user-vacancy/`.
- [x] `openspec/README.md` §10 — the terms "Status event" and "Vacancy access" with `(NEW in change 261223-0916)`.
- [x] `docs/user-data-architecture.md` — set the status of the tables to "built".
- [x] At the archive (README §9): make `openspec/specs/user-vacancy/spec.md`, merge the delta into `dou-adapter`.

## 3. Checks

```bash
pnpm --filter @repo/shared test
```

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

## 4. Results

Before the code, the tests failed as expected: the endpoint gave `404`, and the Prisma client had no model `userVacancy`.

Run on 2026-12-23 in the cloud container (Node.js 26.14.0, pnpm 12.29.0, PostgreSQL 18 with the built-in locale `C.UTF-8`):

| Command                           | Result                                                       |
| --------------------------------- | ------------------------------------------------------------ |
| `pnpm --filter @repo/shared test` | 9 files, 53 tests pass                                       |
| `pnpm --filter back test`         | 42 files, 306 tests pass                                     |
| `pnpm --filter back test:e2e`     | 11 files, 57 tests pass                                      |
| `pnpm --filter back test:db`      | 19 files, 161 tests pass                                     |
| `pnpm test:scripts`               | 47 tests pass                                                |
| `pnpm helpers:check`              | 0 errors                                                     |
| `pnpm lint`                       | 0 errors, 0 warnings                                         |
| `pnpm build`                      | 3 tasks pass                                                 |
| `pnpm security:check`             | 0 errors, 16 review hits: the same hits as before the change |

The migration `20261223114122_user_vacancy` was applied, rolled back with `down.sql` and applied again on the test database. `prisma migrate diff` then shows no difference from `schema.prisma`.
