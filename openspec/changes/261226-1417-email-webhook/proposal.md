# 261226-1417 — Returned emails and spam complaints

Status: Implemented
Type: Feature
Depends on: 261226-1414 (`notification_setting`), 261226-1415 (`email_digest`)
Decisions: WH1–WH8 (`design.md` §1)

## Description

Houndex stops the email digest for an address that does not exist or whose owner reports the email as spam. The settings page tells the customer about it.
Resend can stop the account of Houndex with more than 4% returned emails or more than 0.08% spam complaints. Then no customer gets an email.

## What changes

- NEW endpoint `POST /webhooks/resend` that takes the events of Resend and checks their signature (WH1–WH4).
- The digest goes off after a permanent return, a complaint or a blocked address (WH5, WH6).
- `/settings/notifications` shows the reason (WH7).
- NEW env variable `RESEND_WEBHOOK_SECRET` (WH8).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Endpoints | NEW `POST /webhooks/resend`. `GET /notification-settings` and `PUT /notification-settings` get the field `emailStopped`                                                                                                                                                                                                                                                                                                                                                        |
| Files     | Back app: NEW `apps/back/src/email-webhook/`, `apps/back/src/notification-setting/`, `apps/back/src/main.ts`, `apps/back/src/configure-app.ts`, `apps/back/test/helpers/test-app.ts`, `apps/back/src/common/config/env.ts`, `apps/back/.env.example`, `turbo.json`, `apps/back/prisma/schema.prisma`. Shared: `packages/shared/src/notification-settings.ts`. Front app: `apps/front/src/features/notifications/email-digest-form.tsx`, `apps/front/src/test/mock-back-app.ts` |
| Tests     | NEW `apps/back/src/email-webhook/webhook-signature.spec.ts`, NEW `apps/back/test/email-webhook.db-spec.ts`, `apps/back/test/notification-setting.db-spec.ts`, `apps/back/src/common/config/env.spec.ts`, `apps/front/src/features/notifications/email-digest-form.spec.tsx`                                                                                                                                                                                                    |
| Docs      | `docs/security.md`, `docs/mailer-architecture.md`, `docs/user-data-architecture.md`, `openspec/project.md` §3 and §8, `openspec/README.md` §10                                                                                                                                                                                                                                                                                                                                 |
| Database  | NEW column `notification_setting.email_stop_reason`                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Front app | The settings page tells why the digest is off                                                                                                                                                                                                                                                                                                                                                                                                                                  |

## Validation

- [x] 1. Requirements and scenarios — 4 capabilities: `email-webhook` (NEW, 2 requirements, 12 scenarios), `back-config`, `notification-setting` and `settings-pages` (1 requirement each). Each scenario has WHEN and THEN.
- [x] 2. Names exist — `configureApp()`, `createTestApp()` and `parseEnv()` exist. The new route, files, column and constant are marked NEW. The names of the events come from the documentation of Resend.
- [x] 3. No conflict — the change only adds requirements. The new field `emailStopped` is in the shared data of `notification-setting`.
- [x] 4. Decisions — WH1, WH4–WH6: "Events of the email service". WH2: "Signature of the webhook". WH3: a task, and each signed scenario needs it. WH7: "Stopped email in the settings", "Text for a stopped email". WH8: "Resend webhook secret variable".
- [x] 5. Tests — unit tests and database tests check all scenarios. The signature check, `rawBody` and the example of `design.md` §2 were tried with `svix` 2.11.2 and the real `AppModule`.
- [x] 6. Migration — one migration with `migration.sql` and `down.sql`.
- [x] 7. Writing rules — no banned word, active voice, present tense. 2 new terms are in the glossary task.
- [x] 8. Description — a feature explanation with the business need.
- [x] 9. Change ID — `261226-1417` is the only folder with this ID.
- [x] 10. Diagrams — No diagram.
- [x] 11. Security scenarios — the public route has the scenarios for a wrong signature, no secret and an unknown event. The signature takes the place of the session (WH1).
- [x] 12. Helpers — no listed helper fits. No new helper.
