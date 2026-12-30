# Tasks — 261230-1540 Pages for the email and the password

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] NEW `apps/front/src/features/sign-in/password-sign-in-form.spec.tsx` — "Form with the email and the password".
- [ ] NEW `apps/front/src/features/sign-in/email-form.spec.tsx` — "Form for the email".
- [ ] NEW `apps/front/src/features/sign-in/email-code-text.spec.ts` — "Text of a code".
- [ ] NEW `apps/front/src/features/sign-in/code-form.spec.tsx` — "Step of the code".
- [ ] NEW `apps/front/src/features/sign-in/new-password-form.spec.tsx` — "Step of the password".
- [ ] `apps/front/src/app/(public)/sign-in/page.spec.tsx`, `apps/front/src/app/pages.spec.tsx` — "Sign-in page", "Line about the terms" and the new rows of the page list.
- [ ] NEW `apps/front/journey/sign-up.journey.ts` — the scenario with `(journey)`.

Run `pnpm --filter front test sign-in pages`. Expected failure: the forms and the 3 pages do not exist.

## 2. Code (step 5)

- [ ] `apps/front/src/lib/routes.ts` — the rows of the 3 pages in `ROUTE_ACCESS` (`public`) and `paths`.
- [ ] NEW `apps/front/src/features/sign-in/email-code-text.ts` — `parseEmailCode()`, `showEmailCode()` (EP6).
- [ ] NEW `apps/front/src/features/sign-in/email-flow-store.ts` — the saved flow (EP4).
- [ ] `apps/front/src/features/sign-in/sign-in.api.ts` — the 4 calls, with no retry.
- [ ] NEW `password-sign-in-form.tsx`, `email-form.tsx`, `code-form.tsx`, `new-password-form.tsx`, `set-password.tsx`, `terms-line.tsx` in the same folder — `design.md` §2 to §4 (EP1–EP11).
- [ ] The 3 new pages and `/sign-in`. The pages `/sign-up`, `/forgot-password` and `/set-password` tell search engines not to index them.
- [ ] `apps/front/src/test/mock-back-app.ts` — the 4 endpoints with the code `12345678`.
- [ ] Look at the pages in the light and the dark theme, with a width of 360 and 1280 pixels.
- [ ] `docs/development.md` — how to make an account in development with the code from `apps/back/email-files/`.
- [ ] `docs/auth-architecture.md`, `openspec/project.md` §3 — the pages.
- [ ] At the archive (README §9): make `openspec/specs/email-sign-in-pages/spec.md`. Update `front-access` and the page list of `front-pages`.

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
