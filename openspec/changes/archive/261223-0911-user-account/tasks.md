# Tasks — 261223-0911 User account tables and API

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/test/user-account.db-spec.ts` — all requirements. Build the app with `createTestApp({ verifier })`.

Run `pnpm --filter back test:db user-account`. Expected failure: `user-account.service.ts` does not exist.

## 2. Code (step 5)

- [x] `apps/back/prisma/schema.prisma` — enums `UserRole`, `IdentityProvider`; models `User` (`app_user`), `UserIdentity` (`user_identity`) (`design.md` §2) (UA1–UA5).
- [x] Run `pnpm --filter back db:migrate --name user_account`. Write `down.sql` (rule DB8 of change `261217-1318`) and check it on the test database.
- [x] NEW `packages/shared/src/account.ts` — `Account`. Export it from `packages/shared/src/index.ts`.
- [x] NEW `apps/back/src/user-account/user-account.service.ts` — `signIn()`, `getAccount()`, `deleteAccount()` (UA6–UA8).
- [x] NEW `apps/back/src/user-account/user-account.controller.ts` — `GET /me`, `DELETE /me` with `@CurrentUser()` (UA7, UA8).
- [x] NEW `apps/back/src/user-account/user-account.module.ts` — exports `UserAccountService`. Import it in `app.module.ts`.
- [x] `openspec/project.md` §3 — row `apps/back/src/user-account/`. §4 — the feature module with a controller.
- [x] `openspec/README.md` §10 — the terms "Account" and "Identity" with `(NEW in change 261223-0911)`.
- [x] `docs/user-data-architecture.md` — set the status of the tables to "built".
- [x] At the archive (README §9): make `openspec/specs/user-account/spec.md`.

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

## 4. Results

Before the code, `pnpm --filter back test:db user-account` failed as expected: the module `user-account.service.js` did not exist.

Run on 2026-12-23 in the cloud container (Node.js 26.14.0, pnpm 12.29.0, PostgreSQL 18 with the built-in locale `C.UTF-8`):

| Command                           | Result                                                       |
| --------------------------------- | ------------------------------------------------------------ |
| `pnpm --filter @repo/shared test` | 9 files, 53 tests pass                                       |
| `pnpm --filter back test`         | 38 files, 288 tests pass                                     |
| `pnpm --filter back test:e2e`     | 11 files, 57 tests pass                                      |
| `pnpm --filter back test:db`      | 14 files, 88 tests pass                                      |
| `pnpm test:scripts`               | 47 tests pass                                                |
| `pnpm helpers:check`              | 0 errors                                                     |
| `pnpm lint`                       | 0 errors, 0 warnings                                         |
| `pnpm build`                      | 3 tasks pass                                                 |
| `pnpm security:check`             | 0 errors, 16 review hits: the same hits as before the change |

The migration `20261223110855_user_account` was applied, rolled back with `down.sql` and applied again on the test database. `prisma migrate diff` then shows no difference from `schema.prisma`.
