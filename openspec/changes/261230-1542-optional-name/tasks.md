# Tasks — 261230-1542 Optional name of a customer

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] `packages/shared/src/utils/string.spec.ts` — "Name to show".
- [ ] `apps/back/test/user-account.db-spec.ts` — "Change the name".
- [ ] `apps/front/src/app/(public)/layout.spec.tsx` — "Account menu".
- [ ] NEW `apps/front/src/features/account/name-form.spec.tsx` — "Name of the customer".
- [ ] `apps/front/src/features/account/account-settings.spec.tsx` — "Account page".

Run `pnpm --filter back test:db user-account` and `pnpm --filter front test account layout`. Expected failure: the endpoint returns `404`, and the field does not exist.

## 2. Code (step 5)

- [ ] `packages/shared/src/utils/string.ts` — `displayName()` (ON1, ON2).
- [ ] `apps/back/src/user-account/user-account.controller.ts`, `user-account.service.ts`, NEW `dto/change-name.dto.ts` — `PUT /me/name` (ON3).
- [ ] `apps/front/src/components/site-header.tsx` — ON4.
- [ ] NEW `apps/front/src/features/account/name-form.tsx`, `account.api.ts`, `account-settings.tsx` — ON5.
- [ ] `apps/front/src/test/mock-back-app.ts` — the endpoint.
- [ ] `docs/general-utility.md` — the row of `displayName()`. `docs/user-data-architecture.md` — the endpoint and the empty name.
- [ ] At the archive (README §9): update `user-account`, `front-pages`, `settings-pages` and `shared-helpers` in `openspec/specs/`.

## 3. Checks

```bash
pnpm --filter @repo/shared test
```

```bash
pnpm --filter back test
```

```bash
pnpm --filter back test:db
```

```bash
pnpm --filter front test
```

```bash
pnpm --filter front test:journey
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

```bash
pnpm helpers:check
```
