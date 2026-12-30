# Tasks — 261230-1536 Code by email

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name. A fake `EmailSender` keeps the emails, so a test reads the code from the email. A fake DNS function gives the MX records.

- [ ] NEW `apps/back/test/email-code.db-spec.ts` — "Start of an email flow", "Check of a code".
- [ ] `apps/back/test/auth-email.db-spec.ts` — "Email of an email flow", "Limit of the codes for an address".
- [ ] `apps/back/test/auth-cleanup.db-spec.ts` — "Old email codes are deleted".
- [ ] `apps/back/src/common/config/env.spec.ts` — "Secret of the email codes".

Run `pnpm --filter back test:db email-code`. Expected failure: the endpoints return `404`.

## 2. Code (step 5)

- [ ] `apps/back/prisma/schema.prisma` — model `EmailCode` (`design.md` §2), index on `User.email`.
- [ ] Run `pnpm --filter back db:migrate --name email_code`. Write `down.sql` and check it on the test database.
- [ ] `apps/back/src/common/config/env.ts`, `apps/back/.env.example`, `turbo.json` — `AUTH_CODE_SECRET` (EC11).
- [ ] `packages/shared/src/error-codes.ts` — `CODE_REFUSED`.
- [ ] NEW `apps/back/src/email-code/` — the module, the controller with `@Public()` and `@Throttle()`, the service, `dto/email-code.dto.ts` with `IsAccountEmail()`, `dto/check-code.dto.ts` with `@Matches(/^\d{8}$/)` (EC1–EC3, EC9–EC11). Import the module in `app.module.ts`.
- [ ] NEW `apps/back/src/email-code/code-hash.ts` — the HMAC (EC5). The API and the worker use it.
- [ ] `apps/back/src/auth-email/auth-email.job.ts` — the kind `code`: `design.md` §3 (EC4–EC8). The idempotency key is `email-code/<row ID>/<8 random characters>`.
- [ ] `apps/back/src/auth-cleanup/auth-cleanup.job.ts` — the old codes.
- [ ] `docs/security.md` — SEC-04.12 and the row "Out of scope" (EC12).
- [ ] `docs/deployment.md`, `docs/development.md`, `openspec/project.md` §8 — `AUTH_CODE_SECRET` and the command that makes it.
- [ ] `docs/mailer-architecture.md`, `docs/auth-architecture.md`, `docs/user-data-architecture.md` — the codes and the table.
- [ ] `openspec/README.md` §10 — the terms "Email flow" (from a typed email to a new password) and "Email code" (its 8 digits) with `(NEW in change 261230-1536)`.
- [ ] At the archive (README §9): make `openspec/specs/email-code/spec.md`. Update `back-config` and `user-session`.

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
