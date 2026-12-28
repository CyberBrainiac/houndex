# Tasks — 261225-1319 Frequency only for Telegram

## 1. Unit tests (step 4)

Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] `apps/front/src/features/notifications/telegram-frequency-form.spec.tsx` — requirement "Telegram frequency": the new labels.

Run the tests. They must fail for the expected reason: the form has no such labels.

## 2. Code (step 5)

- [ ] `apps/front/src/features/notifications/telegram-frequency-form.tsx` — the name of the group and the label (NF1, NF2).
- [ ] At the archive (README §9): update the requirement in `openspec/specs/settings-pages/spec.md`.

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
