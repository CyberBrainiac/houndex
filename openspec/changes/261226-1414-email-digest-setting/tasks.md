# Tasks — 261226-1414 Setting of the email digest

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] NEW `apps/back/test/notification-setting.db-spec.ts` — "Read the notification settings", "Change the notification settings". Use `createTestApp({ verifier })`.
- [ ] NEW `apps/front/src/features/notifications/email-digest-form.spec.tsx` — "Email digest setting".
- [ ] NEW `apps/front/src/features/notifications/telegram-frequency-form.spec.tsx` — "Telegram frequency". It replaces `notification-settings-form.spec.tsx`.
- [ ] `apps/front/src/features/notifications/telegram-connection.spec.tsx` — the new field of the demo store. The scenarios stay the same.
- [ ] `apps/front/src/app/pages.spec.tsx` — "Notice of the demo data".

Run `pnpm --filter back test:db notification-setting` and `pnpm --filter front test notifications pages`. Expected failure: the endpoints return `404`, and the new components do not exist.

## 2. Code (step 5)

- [ ] NEW `packages/shared/src/notification-settings.ts`, exported from `packages/shared/src/index.ts` (NS5).
- [ ] `apps/back/prisma/schema.prisma` — model `NotificationSetting` (`design.md` §2) (NS1).
- [ ] Run `pnpm --filter back db:migrate --name notification_setting`. Write `down.sql` (rule DB8 of change `261217-1318`) and check it on the test database.
- [ ] NEW `apps/back/src/notification-setting/` — module, controller, service and `dto/update-notification-settings.dto.ts` (NS2–NS4). Import the module in `app.module.ts`.
- [ ] `apps/front/src/features/notifications/notifications.api.ts` — `getNotificationSettings()` and `updateNotificationSettings()` call the API layer (NS5).
- [ ] NEW `apps/front/src/features/notifications/telegram.api.ts` — the Telegram functions with demo data (NS6). `apps/front/src/lib/demo/demo-data.ts`, `demo-store.ts` — the field `telegram`.
- [ ] NEW `email-digest-form.tsx`, NEW `telegram-frequency-form.tsx`, `telegram-connection.tsx`, `notifications-view.tsx` in `apps/front/src/features/notifications/` — the 2 parts and the texts of `design.md` §3 (NS5, NS6). Delete `notification-settings-form.tsx`.
- [ ] `apps/front/src/components/demo-notice.tsx`, `apps/front/src/features/agent-access/agent-tokens.tsx` — the text as children (NS7).
- [ ] `apps/front/src/test/mock-back-app.ts` — the 2 endpoints.
- [ ] `docs/user-data-architecture.md` — the table and the endpoints. `docs/mailer-architecture.md` — the status line and §10. `openspec/project.md` §3 — the row of the folder.
- [ ] `openspec/README.md` §10 — the term "Notification settings" (the choices of one customer for the digest: one `notification_setting` row) with `(NEW in change 261226-1414)`. Change "Digest": the message with the new vacancies that Houndex sends to a customer in Telegram or by email, by email 1 time a day at most.
- [ ] At the archive (README §9): make `openspec/specs/notification-setting/spec.md`. Update the purpose and the shared data of `settings-pages` and `front-demo-data`.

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

Not started.
