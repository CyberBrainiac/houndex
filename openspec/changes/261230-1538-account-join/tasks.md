# Tasks — 261230-1538 One account for Google and the password

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] `apps/back/test/user-account.db-spec.ts` — "Customer of a provider profile", "Join of a provider profile and a password account".
- [ ] `apps/back/test/google-sign-in.db-spec.ts` — "Mailbox of Google".

Run `pnpm --filter back test:db account google`. Expected failure: the sign-in makes a second customer.

## 2. Code (step 5)

- [ ] `packages/shared/src/error-codes.ts` — `PASSWORD_ACCOUNT` (AJ3).
- [ ] `apps/back/src/google-sign-in/google-token.service.ts` — `ownsMailbox` (AJ1).
- [ ] `apps/back/src/user-account/user-account.service.ts` — `design.md` §2 (AJ2–AJ6).
- [ ] `docs/development.md` — give the role `admin` only to an account with a Google identity (AJ4).
- [ ] `docs/auth-architecture.md`, `docs/user-data-architecture.md` — the join.
- [ ] At the archive (README §9): update `openspec/specs/user-account/spec.md` and `google-sign-in`.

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
