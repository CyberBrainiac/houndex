# Tasks — 261229-1509 Alerts by email

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/src/alerts/alert-template.spec.ts` — "Content of the alert email".
- [x] NEW `apps/back/test/alert-email.db-spec.ts` — "Email of the new alerts". Use a fake `EMAIL_SENDER`.
- [x] `apps/back/src/worker.module.spec.ts` — "Alert email job of the worker".

Run `pnpm --filter back test alert-template worker.module` and `pnpm --filter back test:db alert-email`. Expected failure: `alert-template.ts` and `alert-email.job.ts` do not exist.

## 2. Code (step 5)

- [x] NEW `apps/back/src/alerts/alert-template.ts` — `alertEmail()` and the texts (AE5, `design.md` §2). Use `escapeHtml()`, `siteName()` and `formatKyivDateTime()` of `@repo/shared`.
- [x] NEW `apps/back/src/alerts/alert-email.job.ts` — the job (AE2–AE4, AE7, AE8).
- [x] `apps/back/src/email-digest/email-digest.module.ts` — move `canSendDigest()` to `apps/back/src/common/email/email.module.ts` with the name `canSendEmail()` (AE6). Change its imports.
- [x] `apps/back/src/worker.module.ts` — the job in `workerHandlers()` and the log line (AE6).
- [x] `apps/back/src/alerts/alert-port.ts`, `outbox-alert.service.ts` — the comments name the email channel.
- [x] `docs/scraper-architecture.md` — the alert port (§5.1), the row of the job (§5.3), the email channel and no `process.crash` (§9), and no Telegram channel as an open item (§13).
- [x] `docs/mailer-architecture.md` — the alert email (§4), the key also for the alerts (§7) and the new order of the steps (§10, "Order of the steps before production").
- [x] `docs/deployment.md` §5 — `RESEND_API_KEY` turns on the alerts.
- [x] `openspec/project.md` §3 — the row of `apps/back/src/alerts/`.
- [x] `openspec/README.md` §10 — the term "Alert email": one email to the developer with the alert events that have no `sent_at`. Write `(NEW in change 261229-1509)`. Change "alert channel" in the row "Alert outbox".
- [x] At the archive (README §9): merge the delta into `openspec/specs/scrape-alerts/spec.md`, and name the email in its purpose.

## 3. Checks

```bash
pnpm --filter back test
```

```bash
pnpm --filter back test:db
```

```bash
pnpm helpers:check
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

After the release:

1. The developer adds `RESEND_API_KEY` to `/srv/houndex/secrets/app.env` and starts the worker again.
2. Add one test row to `alert_event` on the server, after the developer agrees. The email must come in 5 minutes.

## 4. Results

Before the code, the 3 test files failed for the expected reason: the 2 new modules did not exist. After the code, the unit tests and the database tests of the change pass. The scenario "Text of a site cannot add HTML" now has the form that `escapeHtml()` gives (`&#60;`), not `&lt;`. The 2 checks after the release are open.

Run on 2026-12-29 in the cloud container (Node.js 26.15.1, pnpm 12.29.0, PostgreSQL 18), with all 6 changes `261229-1506` to `261229-1511`: 401 unit tests, 277 database tests and 59 e2e tests of the back app, 329 tests of the front app and 95 tests of `scripts/` pass. `pnpm lint`, `pnpm build` and `pnpm security:check` give 0 errors.
