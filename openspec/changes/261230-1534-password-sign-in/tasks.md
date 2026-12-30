# Tasks — 261230-1534 Sign-in with the email and the password

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] NEW `apps/back/src/password/password-hasher.spec.ts` — "Hash of a password".
- [ ] NEW `apps/back/test/password-sign-in.db-spec.ts` — "Sign-in with a password", "Same answer for each refused sign-in", "Wait after wrong passwords".

Run `pnpm --filter back test password` and `pnpm --filter back test:db password`. Expected failure: the module does not exist, and the endpoint returns `404`.

## 2. Code (step 5)

- [ ] `apps/back/prisma/schema.prisma` — model `PasswordCredential` (`design.md` §2) (PS1).
- [ ] Run `pnpm --filter back db:migrate --name password_credential`. Write `down.sql` and check it on the test database.
- [ ] `packages/shared/src/error-codes.ts` — `SIGN_IN_REFUSED` (PS5).
- [ ] NEW `apps/back/src/password/password-hasher.ts` — `design.md` §5 (PS2–PS4).
- [ ] NEW `apps/back/src/common/dto/email.decorator.ts` — `IsAccountEmail()`.
- [ ] NEW `apps/back/src/common/rate-limit/key-rate.guard.ts` — `KeyRateGuard` and `EmailRateGuard` (PS7).
- [ ] NEW `apps/back/src/password/password-sign-in.service.ts`, `password-sign-in.controller.ts`, `dto/password-sign-in.dto.ts`, `password.module.ts` — `design.md` §4 (PS5–PS10). Import the module in `app.module.ts`.
- [ ] Measure one hash on the server. Write the time in `docs/auth-architecture.md`.
- [ ] `openspec/project.md` §3 and §4 — the module and the row "Limit for a key".
- [ ] `openspec/README.md` §10 — the term "Password credential" (the row with the email and the hash of the password of a customer) with `(NEW in change 261230-1534)`.
- [ ] `docs/user-data-architecture.md`, `docs/auth-architecture.md` — the table and the status.
- [ ] At the archive (README §9): make `openspec/specs/password-sign-in/spec.md`.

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

```bash
pnpm helpers:check
```
