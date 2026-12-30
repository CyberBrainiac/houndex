# Tasks — 261230-1539 Google button on the sign-in page

## 0. Check with the real Google

- [ ] The developer makes the OAuth client in the Google Cloud Console (`docs/auth-architecture.md`). The JavaScript origins are `https://houndex.online`, `http://localhost` and `http://localhost:3001`.
- [ ] Do GB1 to GB3, GB6 and GB7 on a PC first, with `CSP_MODE=enforce`.
- [ ] Open `/` and click `Sign in`. The button shows, the window opens, and the console has no CSP error. Repeat it in Chrome, Firefox and Edge.
- [ ] Write the result in group 4. When the check fails, stop (`design.md` §1).

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] NEW `apps/front/src/features/sign-in/google-button.spec.tsx` — "Google button".
- [ ] NEW `apps/front/src/features/sign-in/sign-in-ways.spec.tsx` — "Choice to remember the session".
- [ ] `apps/front/src/app/(public)/sign-in/page.spec.tsx` — "Sign-in page".
- [ ] `apps/front/src/lib/session/sign-in-target.spec.ts` — "Target after the sign-in".
- [ ] `apps/front/src/lib/csp.spec.ts`, `apps/front/src/lib/security-headers.spec.ts` — the changed requirements.
- [ ] `apps/front/journey/csp.journey.ts` — the scenario with `(journey)`.

Run `pnpm --filter front test sign-in csp headers`. Expected failure: `google-button.tsx` does not exist, and the policy has no address of Google.

## 2. Code (step 5)

- [ ] `apps/front/src/lib/csp.ts`, `apps/front/src/lib/security-headers.ts` — GB6, GB7.
- [ ] NEW `apps/front/src/features/sign-in/google-button.tsx`, `google-identity.d.ts`, `sign-in.api.ts` — `design.md` §1 to §3 (GB1–GB5).
- [ ] NEW `apps/front/src/features/sign-in/sign-in-ways.tsx`, `remember-choice.tsx` — the checkbox and the Google button with its value (GB10).
- [ ] `apps/front/src/lib/session/sign-in-target.ts` — GB8.
- [ ] `apps/front/src/app/(public)/sign-in/page.tsx` — the Google button and the button of the developer (GB9).
- [ ] `apps/front/src/test/mock-back-app.ts` — the 2 endpoints.
- [ ] `docs/security.md` — SEC-05.8, SEC-05.9 and SEC-06.10.
- [ ] `docs/development.md` "Sign in in development" — both ways. `docs/auth-architecture.md` — the status and the result of group 0.
- [ ] `openspec/project.md` §3 — the folder `features/sign-in/`.
- [ ] At the archive (README §9): make `openspec/specs/google-button/spec.md`. Update `front-security` and `front-access`.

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
