# Tasks — 261225-1319 Frequency only for Telegram

## 1. Unit tests (step 4)

Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] `apps/front/src/features/notifications/notification-settings-form.spec.tsx` — requirement "Digest settings": the new labels, the field `telegramFrequency` and the new scenario "Email digest has no frequency".
- [ ] `apps/front/src/features/notifications/telegram-connection.spec.tsx` — the settings of the demo store have the field `telegramFrequency`. The scenarios stay the same.

Run the tests. The tests of "Digest settings" must fail for the expected reason: the form has no such labels and texts.

## 2. Code (step 5)

- [ ] `apps/front/src/features/notifications/notifications.api.ts` — the type `TelegramFrequency` and the field `telegramFrequency` (NF1).
- [ ] `apps/front/src/lib/demo/demo-data.ts` — the field `telegramFrequency` with `once_a_day` (NF1, NF2).
- [ ] `apps/front/src/features/notifications/notification-settings-form.tsx`, `notifications-view.tsx` — the group, the labels and the text of the email (NF1–NF4).
- [ ] `docs/domain-and-email-setup.md` §4 step 6 — delete the sentence about the old form.
- [ ] At the archive (README §9): update the shared data and the requirement in `openspec/specs/settings-pages/spec.md`.

## 3. Checks

```bash
pnpm --filter front test
```

```bash
pnpm build
```

```bash
pnpm lint
```

```bash
pnpm security:check
```

## 4. Results

Not started.
