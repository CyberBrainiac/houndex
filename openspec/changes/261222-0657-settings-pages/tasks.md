# Tasks — 261222-0657 Settings pages

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name. Each test starts with `resetDemoStore()` and renders inside `Providers`. Mock `endSession()` and `navigator.clipboard`.

- [ ] `apps/front/src/features/account/account-settings.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirement: "Account page".
- [ ] `apps/front/src/features/notifications/telegram-connection.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirement: "Telegram connection".
- [ ] `apps/front/src/features/notifications/notification-settings-form.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirement: "Digest settings".
- [ ] `apps/front/src/features/agent-access/agent-tokens.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirements: "List of agent tokens", "New agent token", "Revocation of an agent token".

Run the tests. They must fail for the expected reason: the new files do not exist.

## 2. Code (step 5)

- [ ] `apps/front/src/lib/demo/demo-data.ts`, `demo-store.ts` — the notification settings and the tokens.
- [ ] `apps/front/src/features/account/account.api.ts`, `account-settings.tsx` (NEW) — SG1, SG2.
- [ ] `apps/front/src/features/notifications/notifications.api.ts`, `telegram-connection.tsx`, `notification-settings-form.tsx` (NEW) — SG3, SG4, SG8.
- [ ] `apps/front/src/features/agent-access/agent-tokens.api.ts`, `agent-tokens.tsx` (NEW) — SG5–SG8.
- [ ] `apps/front/src/app/(protected)/settings/page.tsx`, `notifications/page.tsx`, `agent-access/page.tsx` — render the components below the heading.
- [ ] At the archive (README §9): make `openspec/specs/settings-pages/spec.md`.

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

Write the results here after step 4 and step 5.
