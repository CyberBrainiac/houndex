# Tasks — 261223-1514 Development session

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] `apps/back/src/common/auth/dev-admin-verifier.spec.ts` — "Admin session in development": the scenarios with `verify()`. Use a fake `PrismaService`.
- [ ] NEW `apps/back/test/dev-session.db-spec.ts` — "Admin session in development": the scenarios that need the database. Move "Token opens an admin route in development" from the e2e test to it.
- [ ] `apps/back/test/access-control.e2e-spec.ts` — "Admin session in development": the scenarios that give no session.
- [ ] `apps/back/test/cors.e2e-spec.ts` — "Requests from the front app".
- [ ] `apps/front/src/lib/api/client.spec.ts` — "Request URL and headers".
- [ ] `apps/front/src/lib/env.spec.ts` — "Development token of the front app". Delete "Demo mode switch".
- [ ] `apps/front/src/lib/session/session.spec.ts` — "Session of the back app", "Session of a public page".
- [ ] `apps/front/src/lib/session/actions.spec.ts` — "Start of a development session", "Sign-out".
- [ ] `apps/front/src/app/(public)/sign-in/page.spec.tsx` — "Sign-in page".
- [ ] `apps/front/src/app/(protected)/layout.spec.tsx` — "Demo notice".
- [ ] NEW `apps/front/src/test/mock-back-app.ts` — `createMockBackApp()` with `GET /me` (DS9).
- [ ] NEW `apps/front/journey/mock-back-app.ts` — the HTTP server on port 3100. `GET /health` tells Playwright that it runs.
- [ ] `apps/front/journey/demo-session.ts` — rename it to `session.ts`. `signInAsCustomer()` sets the cookie `__Host-session` with a new value for each test, then opens the page.
- [ ] `apps/front/journey/pages.journey.ts` — "Guard of each protected page", "Pages of errors keep the navigation".

Run the tests. Expected failure: the cookie gives no session, `getSession()` sends no request, and `startDevSession()` does not exist.

## 2. Code (step 5)

- [ ] `apps/back/src/common/auth/dev-admin-verifier.ts` — the cookie and the account row (DS2, DS3).
- [ ] `apps/back/src/app.module.ts` — give `PrismaService` to `createSessionVerifier()`.
- [ ] `apps/back/src/configure-app.ts` — `credentials: true` (DS4).
- [ ] `apps/front/src/lib/api/client.ts` — `credentials: 'include'` (DS4).
- [ ] `apps/front/src/lib/env.ts` — `DEV_ADMIN_TOKEN` in place of `DEMO_MODE`.
- [ ] `apps/front/src/lib/session/session.ts` — `getSession()`, `getOptionalSession()`, `isDevSessionOn()` (DS5–DS7). Delete the demo sessions (DS8).
- [ ] `apps/front/src/lib/session/actions.ts` — `startDevSession()`, `endSession()` with the new cookie name.
- [ ] `apps/front/src/app/(public)/layout.tsx`, `page.tsx`, `sign-in/page.tsx` — `getOptionalSession()` and the button (DS6, DS7).
- [ ] `apps/front/src/app/(protected)/layout.tsx` — the notice with no condition (DS8).
- [ ] `apps/front/playwright.config.ts` — start the mock back app, set `NEXT_PUBLIC_API_URL=http://localhost:3100`, delete `DEMO_MODE`.
- [ ] `turbo.json` — delete `DEMO_MODE` from `passThroughEnv`.
- [ ] `apps/front/.env.example`, `apps/back/.env.example` — `DEV_ADMIN_TOKEN` with a comment and no value (SEC-07.1).
- [ ] `README.md` "Admin endpoints in development" — rename it to "Sign in in development": the same token in `apps/back/.env` and `apps/front/.env.local`, then the button.
- [ ] `docs/security.md` §4 "Development admin" — the cookie, the account and the two conditions of the front app.
- [ ] `docs/api-layer-client.md` §9 — the row "Sign-in token": the session cookie goes with each call.
- [ ] `docs/user-data-architecture.md` §7 — the row of the sign-in: the development session opens all endpoints.
- [ ] `openspec/project.md` §3 (session folder, test helpers), §4 (session verifier), §8 (`DEV_ADMIN_TOKEN` of both apps, no `DEMO_MODE`).
- [ ] `openspec/README.md` §10 — the terms "Session cookie", "Development session" and "Mock back app" with `(NEW in change 261223-1514)`. Update "Session" and "Development admin". Delete "Demo mode" and "Demo session".
- [ ] At the archive (README §9): merge the 6 deltas. Update the purpose of `front-access`.

## 3. Checks

```bash
pnpm --filter back test
```

```bash
pnpm --filter back test:e2e
```

```bash
pnpm --filter back test:db
```

```bash
pnpm --filter front test
```

```bash
pnpm --filter front test:journey --trace off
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

Check by hand in Chrome: start `pnpm dev`, open `/sign-in`, click the button, and open `/settings`. The page shows the name `Developer`.
