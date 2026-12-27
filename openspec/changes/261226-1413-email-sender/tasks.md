# Tasks — 261226-1413 Email sender

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/src/common/email/resend-email-sender.spec.ts` — "Email through Resend", "Kinds of email errors". Use `createSafeFetch()` with a fake transport.
- [x] NEW `apps/back/src/common/email/log-email-sender.spec.ts` — "Email in the log".
- [x] NEW `apps/back/src/common/email/email.module.spec.ts` — "Choice of the email sender".
- [x] `apps/back/src/common/config/env.spec.ts` — "Resend key variable".

Run `pnpm --filter back test email env`. Expected failure: the files of `common/email/` do not exist, and `parseEnv()` ignores `RESEND_API_KEY`.

## 2. Code (step 5)

- [x] `apps/back/src/common/config/env.ts`, `apps/back/.env.example`, `passThroughEnv` in `turbo.json` — `RESEND_API_KEY` (ES5, SEC-07.3). In `.env.example`, the line is a comment with no value.
- [x] `apps/back/src/common/outbound/allowed-hosts.ts` — `api.resend.com` (ES3, SEC-08.1).
- [x] NEW `apps/back/src/common/email/email-sender.ts`, `email-error.ts` — the shapes of `design.md` §2 (ES1, ES4).
- [x] NEW `apps/back/src/common/email/resend-email-sender.ts` — the request and the kinds of `design.md` §3 (ES2, ES4, ES6, ES7).
- [x] NEW `apps/back/src/common/email/log-email-sender.ts` (ES5, ES6).
- [x] NEW `apps/back/src/common/email/email.module.ts` — gives and exports `EMAIL_SENDER` (ES5).
- [x] `openspec/project.md` §3 — the row of the folder. `openspec/project.md` §8 — the row of the variable.
- [x] `openspec/README.md` §10 — the terms "Email message" (the finished email: sender, address, subject, HTML and text) and "Email error" (an `EmailError` with a kind), each with `(NEW in change 261226-1413)`.
- [x] `docs/mailer-architecture.md` — the status line and §10.
- [x] At the archive (README §9): make `openspec/specs/email-sender/spec.md` and update `openspec/specs/back-config/spec.md`.

## 3. Checks

```bash
pnpm --filter back test
```

```bash
pnpm test:scripts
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

Before the code, the tests failed as expected: the files of `common/email/` did not exist, and `parseEnv()` ignored `RESEND_API_KEY`.

Run on 2026-12-27 in the cloud container (Node.js 26.14.0, pnpm 12.29.0):

| Command                   | Result                   |
| ------------------------- | ------------------------ |
| `pnpm --filter back test` | 49 files, 357 tests pass |
| `pnpm test:scripts`       | 51 tests pass            |
| `pnpm lint`               | 0 errors, 0 warnings     |
| `pnpm build`              | 3 tasks pass             |
| `pnpm security:check`     | 0 errors                 |

No request went to the real Resend.
