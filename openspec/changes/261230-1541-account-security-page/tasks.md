# Tasks — 261230-1541 Sign-out and password on the account page

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] `apps/front/src/lib/session/actions.spec.ts` — "Sign-out".
- [ ] `apps/front/src/lib/session/session.spec.ts` — "Session of the back app".
- [ ] NEW `apps/front/src/features/account/change-password-form.spec.tsx` — "Change of the password".
- [ ] `apps/front/src/features/account/account-settings.spec.tsx` — "Sign-out on all devices".

Run `pnpm --filter front test session account`. Expected failure: `endSession()` sends no request, and the form does not exist.

## 2. Code (step 5)

- [ ] `apps/front/src/lib/session/session.ts` — `hasPassword` (AS3). Export the function that makes the headers of a call with the session cookie.
- [ ] `apps/front/src/lib/session/actions.ts` — AS1, AS2.
- [ ] NEW `apps/front/src/features/account/change-password-form.tsx`, `account.api.ts`, `account-settings.tsx` — `design.md` §2 (AS3–AS5).
- [ ] `apps/front/src/app/(app)/(protected)/settings/page.tsx` — `hasPassword`.
- [ ] `apps/front/src/test/mock-back-app.ts` — the 3 endpoints.
- [ ] `docs/auth-architecture.md`, `docs/user-data-architecture.md` — the page and the sign-out.
- [ ] At the archive (README §9): update `openspec/specs/settings-pages/spec.md` and `front-access`.

## 3. Checks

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
