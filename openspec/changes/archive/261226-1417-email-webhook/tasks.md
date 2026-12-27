# Tasks — 261226-1417 Returned emails and spam complaints

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/src/email-webhook/webhook-signature.spec.ts` — "Signature of the webhook". Use the example of `design.md` §2.
- [x] NEW `apps/back/test/email-webhook.db-spec.ts` — "Events of the email service".
- [x] `apps/back/test/notification-setting.db-spec.ts` — "Stopped email in the settings".
- [x] `apps/back/src/common/config/env.spec.ts` — "Resend webhook secret variable".
- [x] `apps/front/src/features/notifications/email-digest-form.spec.tsx` — "Text for a stopped email".

Run `pnpm --filter back test webhook env`, `pnpm --filter back test:db webhook notification-setting` and `pnpm --filter front test notifications`. Expected failure: the endpoint returns `404`, and the settings have no `emailStopped`.

## 2. Code (step 5)

- [x] `apps/back/src/common/config/env.ts`, `apps/back/.env.example`, `passThroughEnv` in `turbo.json` — `RESEND_WEBHOOK_SECRET` (WH8, SEC-07.3).
- [x] `apps/back/prisma/schema.prisma` — NEW enum `EmailStopReason` (`bounced`, `complained`, `suppressed`) and the column `email_stop_reason`, which can be `null` (WH6).
- [x] Run `pnpm --filter back db:migrate --name email_stop_reason`. Write `down.sql` (rule DB8 of change `261217-1318`) and check it on the test database.
- [x] `apps/back/src/configure-app.ts` — `APP_OPTIONS`. `apps/back/src/main.ts` and `apps/back/test/helpers/test-app.ts` use it (WH3).
- [x] NEW `apps/back/src/email-webhook/webhook-signature.ts` (WH2). NEW `email-webhook.module.ts`, `email-webhook.controller.ts`, `email-webhook.service.ts` in the same folder (WH1, WH4–WH6). Import the module in `app.module.ts`.
- [x] `packages/shared/src/notification-settings.ts`, `apps/back/src/notification-setting/` — `emailStopped` (WH7).
- [x] `apps/front/src/features/notifications/email-digest-form.tsx`, `apps/front/src/test/mock-back-app.ts` — the text of `design.md` §4 (WH7).
- [x] `docs/security.md` — NEW rule in SEC-01 for a public webhook route. It checks the signature of the raw body, the age of the message and the shape. It needs no DTO: add this exception to SEC-02.2.
- [x] `docs/user-data-architecture.md` — the column and the endpoint. `docs/mailer-architecture.md` — the status line and §10. `openspec/project.md` §3 and §8 — the folder and the variable.
- [x] `openspec/README.md` §10 — 2 terms with `(NEW in change 261226-1417)`. "Webhook": a route that another service calls when something happens there. "Stopped email": the email service cannot send to the address of a customer.
- [x] At the archive (README §9): make `openspec/specs/email-webhook/spec.md`. Update `notification-setting`, `settings-pages` and `back-config`.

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

Before the code, the tests failed as expected: the endpoint returned `404`, `parseEnv()` ignored the variable, and the settings had no `emailStopped`.

Run on 2026-12-27 in the cloud container (Node.js 26.14.0, pnpm 12.29.0, PostgreSQL 18):

| Command                       | Result                   |
| ----------------------------- | ------------------------ |
| `pnpm --filter back test`     | 52 files, 373 tests pass |
| `pnpm --filter back test:e2e` | 11 files, 59 tests pass  |
| `pnpm --filter back test:db`  | 27 files, 265 tests pass |
| `pnpm --filter front test`    | 69 files, 321 tests pass |
| `pnpm lint`                   | 0 errors, 0 warnings     |
| `pnpm build`                  | 3 tasks pass             |
| `pnpm security:check`         | 0 errors                 |

`down.sql` and a second `db:deploy` work on the test database. The built back app also got an event with a signature of `openssl`: the answer was `200` and the digest went off. With a wrong signature, the answer was `401`. The journey tests of the front app pass (22 tests). The check with the real Resend comes after the deployment.
