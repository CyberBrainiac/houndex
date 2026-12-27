# 261226-1414 — Setting of the email digest

Status: Implemented
Type: Feature
Depends on: none
Decisions: NS1–NS7 (`design.md` §1)

## Description

A customer turns the email digest on and off at `/settings/notifications`, and Houndex saves the choice. The digest comes 1 time a day at most, so the page has no frequency for it.
Today the page keeps this choice only in the memory of the browser, and one frequency applies to email and Telegram. The Telegram part of the page still works with demo data.

## What changes

- NEW table `notification_setting` with the time when the customer turned the digest on (NS1).
- NEW endpoints `GET /notification-settings` and `PUT /notification-settings` (NS2, NS3).
- The page has 2 parts: `Email` with real data, and `Telegram` with the connection and the frequency (NS5, NS6).
- The notice of the demo data is in the Telegram part and has its own text (NS7).

The digest job comes with change `261226-1415`. Before it, the setting sends no email.

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | NEW `GET /notification-settings`, NEW `PUT /notification-settings`                                                                                                                                                                                                                                                                                                                                                                             |
| Files     | Back app: `apps/back/prisma/schema.prisma`, NEW `apps/back/src/notification-setting/`, `apps/back/src/app.module.ts`. Shared: NEW `packages/shared/src/notification-settings.ts`. Front app: `apps/front/src/features/notifications/` (NEW `email-digest-form.tsx`, NEW `telegram-frequency-form.tsx`, NEW `telegram.api.ts`), `apps/front/src/lib/demo/`, `apps/front/src/components/demo-notice.tsx`, `apps/front/src/test/mock-back-app.ts` |
| Tests     | NEW `apps/back/test/notification-setting.db-spec.ts`, NEW `email-digest-form.spec.tsx`, NEW `telegram-frequency-form.spec.tsx`, `telegram-connection.spec.tsx`, `apps/front/src/app/pages.spec.tsx`                                                                                                                                                                                                                                            |
| Docs      | `docs/user-data-architecture.md`, `docs/mailer-architecture.md`, `openspec/project.md` §3, `openspec/README.md` §10                                                                                                                                                                                                                                                                                                                            |
| Database  | NEW table `notification_setting`                                                                                                                                                                                                                                                                                                                                                                                                               |
| Front app | The checkbox of the email digest saves the choice in the back app                                                                                                                                                                                                                                                                                                                                                                              |

## Validation

- [x] 1. Requirements and scenarios — 3 capabilities: `notification-setting` (NEW, 2 requirements, 11 scenarios), `settings-pages` (3 requirements, 1 removed) and `front-demo-data` (2 requirements). Each scenario has WHEN and THEN.
- [x] 2. Names exist — the changed files exist. The new files, the endpoints and the table are marked NEW.
- [x] 3. No conflict — change `261225-1319` depends on this change and modifies its requirement "Telegram frequency".
- [x] 4. Decisions — NS1–NS4: `notification-setting`. NS5, NS6: "Email digest setting", "Telegram frequency", "Demo store". NS7: "Notice of the demo data".
- [x] 5. Tests — database tests and front tests check all scenarios. The SQL statement of NS3 was tried with PostgreSQL 18.
- [x] 6. Migration — one migration with `migration.sql` and `down.sql`.
- [x] 7. Writing rules — no banned word, active voice, present tense. 1 new term is in the glossary task.
- [x] 8. Description — a feature explanation, then the limit of today.
- [x] 9. Change ID — `261226-1414` is the only folder with this ID.
- [x] 10. Diagrams — No diagram.
- [x] 11. Security scenarios — the 2 endpoints have the scenarios for no session, another customer, wrong input and a request from another site.
- [x] 12. Helpers — no listed helper fits. No new helper.
