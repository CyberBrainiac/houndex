# Tasks — 261229-1509 Alerts by email

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] NEW `apps/back/src/alerts/alert-template.spec.ts` — "Content of the alert email".
- [ ] NEW `apps/back/test/alert-email.db-spec.ts` — "Email of the new alerts". Use a fake `EMAIL_SENDER`.
- [ ] `apps/back/src/worker.module.spec.ts` — "Alert email job of the worker".

Run `pnpm --filter back test alert-template worker.module` and `pnpm --filter back test:db alert-email`. Expected failure: `alert-template.ts` and `alert-email.job.ts` do not exist.

## 2. Code (step 5)

- [ ] NEW `apps/back/src/alerts/alert-template.ts` — `alertEmail()` and the texts (AE5, `design.md` §2). Use `escapeHtml()`, `siteName()` and `formatKyivDateTime()` of `@repo/shared`.
- [ ] NEW `apps/back/src/alerts/alert-email.job.ts` — the job (AE2–AE4, AE7, AE8).
- [ ] `apps/back/src/email-digest/email-digest.module.ts` — move `canSendDigest()` to `apps/back/src/common/email/email.module.ts` with the name `canSendEmail()` (AE6). Change its imports.
- [ ] `apps/back/src/worker.module.ts` — the job in `workerHandlers()` and the log line (AE6).
- [ ] `apps/back/src/alerts/alert-port.ts`, `outbox-alert.service.ts` — the comments name the email channel.
- [ ] `docs/scraper-architecture.md` — the alert port (§5.1), the row of the job (§5.3), the email channel and no `process.crash` (§9), and no Telegram channel as an open item (§13).
- [ ] `docs/mailer-architecture.md` — the alert email (§4), the key also for the alerts (§7) and the new order of the steps (§10, "Order of the steps before production").
- [ ] `docs/deployment.md` §5 — `RESEND_API_KEY` turns on the alerts.
- [ ] `openspec/project.md` §3 — the row of `apps/back/src/alerts/`.
- [ ] `openspec/README.md` §10 — the term "Alert email": one email to the developer with the alert events that have no `sent_at`. Write `(NEW in change 261229-1509)`. Change "alert channel" in the row "Alert outbox".
- [ ] At the archive (README §9): merge the delta into `openspec/specs/scrape-alerts/spec.md`, and name the email in its purpose.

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

To write after the steps 4 and 5.
