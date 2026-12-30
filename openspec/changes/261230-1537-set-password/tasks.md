# Tasks — 261230-1537 New account, password restore and password reset

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] NEW `packages/shared/src/password-rules.spec.ts` — the lengths 14, 15, 128 and 129, and a password with 15 emoji.
- [ ] NEW `apps/back/src/password/stolen-password.service.spec.ts` — "Rules of a password", the scenarios of Pwned Passwords.
- [ ] NEW `apps/back/test/set-password.db-spec.ts` — all other scenarios of `set-password`.
- [ ] `apps/back/test/user-account.db-spec.ts` — "Read the account".

Run `pnpm --filter back test:db set-password`. Expected failure: the endpoints return `404`.

## 2. Code (step 5)

- [ ] NEW `packages/shared/src/password-rules.ts`, `packages/shared/src/account.ts`, `packages/shared/src/error-codes.ts` — `design.md` §3 and §4 (SP8).
- [ ] `apps/back/src/common/outbound/allowed-hosts.ts` — `api.pwnedpasswords.com`.
- [ ] NEW `apps/back/src/password/stolen-password.service.ts` — SP9.
- [ ] NEW `apps/back/src/password/set-password.service.ts`, `set-password.controller.ts`, `dto/set-password.dto.ts` — `design.md` §2 (SP1–SP5).
- [ ] NEW `apps/back/src/password/change-password.controller.ts`, `dto/change-password.dto.ts` — `PUT /me/password` with a `KeyRateGuard` for the user ID (SP6, SP7).
- [ ] `apps/back/src/user-account/user-account.service.ts` — `hasPassword` (SP6).
- [ ] `apps/front/src/test/mock-back-app.ts` — `hasPassword` of the accounts.
- [ ] `docs/security.md` — SEC-04.8 (SP8). `docs/auth-architecture.md` — the status of the flows.
- [ ] `openspec/project.md` §3 — the new files of `password/`.
- [ ] `openspec/README.md` §10 — the terms "Password restore" (new password after an email code) and "Password reset" (new password with the current one) with `(NEW in change 261230-1537)`.
- [ ] At the archive (README §9): make `openspec/specs/set-password/spec.md`. Update `user-account`.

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
