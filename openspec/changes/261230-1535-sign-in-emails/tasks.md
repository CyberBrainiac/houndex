# Tasks — 261230-1535 Emails of the sign-in

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] NEW `apps/back/src/auth-email/auth-email-templates.spec.ts` — "Content of the sign-in emails".
- [ ] NEW `apps/back/test/auth-email.db-spec.ts` — "Notice emails", "Job of the sign-in emails".
- [ ] NEW `apps/back/src/common/email/file-email-sender.spec.ts` — "Email in a file".
- [ ] `apps/back/src/common/email/email.module.spec.ts` — "Choice of the email sender".

Run `pnpm --filter back test email` and `pnpm --filter back test:db auth-email`. Expected failure: the folder `auth-email` does not exist.

## 2. Code (step 5)

- [ ] NEW `apps/back/src/common/email/email-layout.ts` — the colors, the frame and the link of `digest-template.ts` (SE1). The tests of the digest do not change.
- [ ] NEW `apps/back/src/auth-email/auth-email-templates.ts` — `design.md` §2 (SE1, SE2).
- [ ] NEW `apps/back/src/auth-email/auth-email.job.ts`, `auth-email.module.ts` — `design.md` §3 (SE3–SE6). Add the job to `workerHandlers()` when `canSendEmail(env)`.
- [ ] NEW `apps/back/src/auth-email/auth-email-request.module.ts` — `AuthEmailQueue.send()` for the API.
- [ ] NEW `apps/back/src/common/email/file-email-sender.ts`, `email.module.ts`, `.gitignore` — SE7.
- [ ] `apps/back/src/email-digest/preview-digest.ts` — the new emails (SE8).
- [ ] `docs/mailer-architecture.md` — the types of emails, the sender, the queue and the files.
- [ ] `docs/development.md` — where to read an email in development. `docs/domain-and-email-setup.md` — the domain `account.houndex.online`.
- [ ] `openspec/project.md` §3 and §8 — the folder and the text of `RESEND_API_KEY`.
- [ ] `openspec/README.md` §10 — the term "Notice email" (an email that tells the owner about a change in the account) with `(NEW in change 261230-1535)`.
- [ ] At the archive (README §9): make `openspec/specs/auth-email/spec.md`. Update `email-sender`.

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
