# Tasks — 261226-1414 Setting of the email digest

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/test/notification-setting.db-spec.ts` — "Read the notification settings", "Change the notification settings". Use `createTestApp({ verifier })`.
- [x] NEW `apps/front/src/features/notifications/email-digest-form.spec.tsx` — "Email digest setting".
- [x] NEW `apps/front/src/features/notifications/telegram-frequency-form.spec.tsx` — "Telegram frequency". It replaces `notification-settings-form.spec.tsx`.
- [x] `apps/front/src/features/notifications/telegram-connection.spec.tsx` — the new field of the demo store. The scenarios stay the same.
- [x] `apps/front/src/app/pages.spec.tsx` — "Notice of the demo data".

Run `pnpm --filter back test:db notification-setting` and `pnpm --filter front test notifications pages`. Expected failure: the endpoints return `404`, and the new components do not exist.

## 2. Code (step 5)

- [x] NEW `packages/shared/src/notification-settings.ts`, exported from `packages/shared/src/index.ts` (NS5).
- [x] `apps/back/prisma/schema.prisma` — model `NotificationSetting` (`design.md` §2) (NS1).
- [x] Run `pnpm --filter back db:migrate --name notification_setting`. Write `down.sql` (rule DB8 of change `261217-1318`) and check it on the test database.
- [x] NEW `apps/back/src/notification-setting/` — module, controller, service and `dto/update-notification-settings.dto.ts` (NS2–NS4). Import the module in `app.module.ts`.
- [x] `apps/front/src/features/notifications/notifications.api.ts` — `getNotificationSettings()` and `updateNotificationSettings()` call the API layer (NS5).
- [x] NEW `apps/front/src/features/notifications/telegram.api.ts` — the Telegram functions with demo data (NS6). `apps/front/src/lib/demo/demo-data.ts`, `demo-store.ts` — the field `telegram`.
- [x] NEW `email-digest-form.tsx`, NEW `telegram-frequency-form.tsx`, NEW `settings-form.tsx` (the button and the messages of both forms), `telegram-connection.tsx`, `notifications-view.tsx` in `apps/front/src/features/notifications/` — the 2 parts and the texts of `design.md` §3 (NS5, NS6). Delete `notification-settings-form.tsx`.
- [x] `apps/front/src/components/demo-notice.tsx`, `apps/front/src/features/agent-access/agent-tokens.tsx` — the text as children (NS7).
- [x] `apps/front/src/test/mock-back-app.ts` — the 2 endpoints.
- [x] `docs/user-data-architecture.md` — the table and the endpoints. `docs/mailer-architecture.md` — the status line and §10. `openspec/project.md` §3 — the row of the folder.
- [x] `openspec/README.md` §10 — the term "Notification settings" (the choices of one customer for the digest: one `notification_setting` row) with `(NEW in change 261226-1414)`. Change "Digest": the message with the new vacancies that Houndex sends to a customer in Telegram or by email, by email 1 time a day at most.
- [x] At the archive (README §9): make `openspec/specs/notification-setting/spec.md`. Update the purpose and the shared data of `settings-pages` and `front-demo-data`.

## 3. Checks

```bash
pnpm --filter @repo/shared test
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

## 4. Results

Before the code, the tests failed as expected: the endpoints and the new components did not exist, and the notice had the old text.

Run on 2026-12-27 in the cloud container (Node.js 26.14.0, pnpm 12.29.0, PostgreSQL 18):

| Command                           | Result                   |
| --------------------------------- | ------------------------ |
| `pnpm --filter @repo/shared test` | 9 files, 53 tests pass   |
| `pnpm --filter back test:db`      | 24 files, 229 tests pass |
| `pnpm --filter front test`        | 68 files, 313 tests pass |
| `pnpm lint`                       | 0 errors, 0 warnings     |
| `pnpm build`                      | 3 tasks pass             |
| `pnpm security:check`             | 0 errors                 |

`down.sql` and a second `db:deploy` work on the test database, and the schema has no difference after them.
