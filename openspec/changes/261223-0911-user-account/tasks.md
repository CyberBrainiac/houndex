# Tasks — 261223-0911 User account tables and API

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/test/user-account.db-spec.ts` — all requirements. Build the app with `createTestApp({ verifier })`.

Run `pnpm --filter back test:db user-account`. Expected failure: `user-account.service.ts` does not exist.

## 2. Code (step 5)

- [ ] `apps/back/prisma/schema.prisma` — enums `UserRole`, `IdentityProvider`; models `User` (`app_user`), `UserIdentity` (`user_identity`) (`design.md` §2) (UA1–UA5).
- [ ] Run `pnpm --filter back db:migrate --name user_account`. Write `down.sql` (rule DB8 of change `261217-1318`) and check it on the test database.
- [ ] NEW `packages/shared/src/account.ts` — `Account`. Export it from `packages/shared/src/index.ts`.
- [ ] NEW `apps/back/src/user-account/user-account.service.ts` — `signIn()`, `getAccount()`, `deleteAccount()` (UA6–UA8).
- [ ] NEW `apps/back/src/user-account/user-account.controller.ts` — `GET /me`, `DELETE /me` with `@CurrentUser()` (UA7, UA8).
- [ ] NEW `apps/back/src/user-account/user-account.module.ts` — exports `UserAccountService`. Import it in `app.module.ts`.
- [ ] `openspec/project.md` §3 — row `apps/back/src/user-account/`. §4 — the feature module with a controller.
- [ ] `openspec/README.md` §10 — the terms "Account" and "Identity" with `(NEW in change 261223-0911)`.
- [ ] `docs/user-data-architecture.md` — set the status of the tables to "built".
- [ ] At the archive (README §9): make `openspec/specs/user-account/spec.md`.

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
