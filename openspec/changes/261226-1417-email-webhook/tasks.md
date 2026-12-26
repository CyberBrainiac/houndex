# Tasks — 261226-1417 Returned emails and spam complaints

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] NEW `apps/back/src/email-webhook/webhook-signature.spec.ts` — "Signature of the webhook". Use the example of `design.md` §2.
- [ ] NEW `apps/back/test/email-webhook.db-spec.ts` — "Events of the email service".
- [ ] `apps/back/test/notification-setting.db-spec.ts` — "Stopped email in the settings".
- [ ] `apps/back/src/common/config/env.spec.ts` — "Resend webhook secret variable".
- [ ] `apps/front/src/features/notifications/email-digest-form.spec.tsx` — "Text for a stopped email".

Run `pnpm --filter back test webhook env`, `pnpm --filter back test:db webhook notification-setting` and `pnpm --filter front test notifications`. Expected failure: the endpoint returns `404`, and the settings have no `emailStopped`.

## 2. Code (step 5)

- [ ] `apps/back/src/common/config/env.ts`, `apps/back/.env.example`, `passThroughEnv` in `turbo.json` — `RESEND_WEBHOOK_SECRET` (WH8, SEC-07.3).
- [ ] `apps/back/prisma/schema.prisma` — NEW enum `EmailStopReason` (`bounced`, `complained`, `suppressed`) and the column `email_stop_reason`, which can be `null` (WH6).
- [ ] Run `pnpm --filter back db:migrate --name email_stop_reason`. Write `down.sql` (rule DB8 of change `261217-1318`) and check it on the test database.
- [ ] `apps/back/src/configure-app.ts` — `APP_OPTIONS`. `apps/back/src/main.ts` and `apps/back/test/helpers/test-app.ts` use it (WH3).
- [ ] NEW `apps/back/src/email-webhook/webhook-signature.ts` (WH2). NEW `email-webhook.module.ts`, `email-webhook.controller.ts`, `email-webhook.service.ts` in the same folder (WH1, WH4–WH6). Import the module in `app.module.ts`.
- [ ] `packages/shared/src/notification-settings.ts`, `apps/back/src/notification-setting/` — `emailStopped` (WH7).
- [ ] `apps/front/src/features/notifications/email-digest-form.tsx`, `apps/front/src/test/mock-back-app.ts` — the text of `design.md` §4 (WH7).
- [ ] `docs/security.md` — NEW rule in SEC-01 for a public webhook route. It checks the signature of the raw body, the age of the message and the shape. It needs no DTO: add this exception to SEC-02.2.
- [ ] `docs/user-data-architecture.md` — the column and the endpoint. `docs/mailer-architecture.md` — the status line and §10. `openspec/project.md` §3 and §8 — the folder and the variable.
- [ ] `openspec/README.md` §10 — 2 terms with `(NEW in change 261226-1417)`. "Webhook": a route that another service calls when something happens there. "Stopped email": the email service cannot send to the address of a customer.
- [ ] At the archive (README §9): make `openspec/specs/email-webhook/spec.md`. Update `notification-setting`, `settings-pages` and `back-config`.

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
pnpm --filter front test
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

After the deployment, the developer makes the webhook in the dashboard of Resend with the 3 events of `design.md` §3. Then the developer sends one email to `bounced@resend.dev` and looks at the event in the dashboard: the answer is `200`.

## 4. Results

Not started.
