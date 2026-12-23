# Tasks — 261223-1514 Development session

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/back/src/common/auth/dev-admin-verifier.spec.ts` — "Admin session in development": the scenarios with `verify()`. Use a fake `PrismaService`.
- [x] NEW `apps/back/test/dev-session.db-spec.ts` — "Admin session in development": the scenarios that need the database. Move "Token opens an admin route in development" from the e2e test to it.
- [x] `apps/back/test/access-control.e2e-spec.ts` — "Admin session in development": the scenarios that give no session.
- [x] `apps/back/test/cors.e2e-spec.ts` — "Requests from the front app".
- [x] `apps/front/src/lib/api/client.spec.ts` — "Request URL and headers".
- [x] `apps/front/src/lib/env.spec.ts` — "Development token of the front app". Delete "Demo mode switch".
- [x] `apps/front/src/lib/session/session.spec.ts` — "Session of the back app". NEW `apps/front/src/app/(public)/stopped-back-app.spec.tsx` — "Session of a public page".
- [x] `apps/front/src/lib/session/actions.spec.ts` — "Start of a development session", "Sign-out".
- [x] `apps/front/src/app/(public)/sign-in/page.spec.tsx` — "Sign-in page".
- [x] `apps/front/src/app/(protected)/layout.spec.tsx` — "Demo notice".
- [x] NEW `apps/front/src/test/mock-back-app.ts` — `createMockBackApp()` with `GET /me` (DS9).
- [x] NEW `apps/front/journey/mock-back-app.ts` — the HTTP server on port 3100. `GET /health` tells Playwright that it runs.
- [x] `apps/front/journey/demo-session.ts` — rename it to `session.ts`. `signInAsCustomer()` sets the cookie `__Host-session` with a new value for each test, then opens the page.
- [x] `apps/front/journey/pages.journey.ts` — "Guard of each protected page", "Pages of errors keep the navigation".

Run the tests. Expected failure: the cookie gives no session, `getSession()` sends no request, and `startDevSession()` does not exist.

## 2. Code (step 5)

- [x] `apps/back/src/common/auth/dev-admin-verifier.ts` — the cookie and the account row (DS2, DS3).
- [x] `apps/back/src/app.module.ts` — give `PrismaService` to `createSessionVerifier()`.
- [x] `apps/back/src/configure-app.ts` — `credentials: true` (DS4).
- [x] `apps/front/src/lib/api/client.ts` — `credentials: 'include'` (DS4).
- [x] `apps/front/src/lib/env.ts` — `DEV_ADMIN_TOKEN` in place of `DEMO_MODE`.
- [x] `apps/front/src/lib/session/session.ts` — `getSession()`, `getOptionalSession()`, `isDevSessionOn()` (DS5–DS7). Delete the demo sessions (DS8).
- [x] `apps/front/src/lib/session/actions.ts` — `startDevSession()`, `endSession()` with the new cookie name.
- [x] `apps/front/src/app/(public)/layout.tsx`, `page.tsx`, `sign-in/page.tsx` — `getOptionalSession()` and the button (DS6, DS7).
- [x] `apps/front/src/app/(protected)/layout.tsx` — the notice with no condition (DS8).
- [x] `apps/front/playwright.config.ts` — start the mock back app, set `NEXT_PUBLIC_API_URL=http://localhost:3100`, delete `DEMO_MODE`.
- [x] `turbo.json` — delete `DEMO_MODE` from `passThroughEnv`.
- [x] `apps/front/.env.example`, `apps/back/.env.example` — `DEV_ADMIN_TOKEN` with a comment and no value (SEC-07.1).
- [x] `README.md` "Admin endpoints in development" — rename it to "Sign in in development": the same token in `apps/back/.env` and `apps/front/.env.local`, then the button.
- [x] `docs/security.md` §4 "Development admin" — the cookie, the account and the two conditions of the front app.
- [x] `docs/api-layer-client.md` §9 — the row "Sign-in token": the session cookie goes with each call.
- [x] `docs/user-data-architecture.md` §7 — the row of the sign-in: the development session opens all endpoints.
- [x] `openspec/project.md` §3 (session folder, test helpers), §4 (session verifier), §8 (`DEV_ADMIN_TOKEN` of both apps, no `DEMO_MODE`).
- [x] `openspec/README.md` §10 — the terms "Session cookie", "Development session" and "Mock back app" with `(NEW in change 261223-1514)`. Update "Session" and "Development admin". Delete "Demo mode" and "Demo session".
- [x] At the archive (README §9): merge the 6 deltas. Update the purpose of `front-access`.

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

## 4. Results

Before the code, the tests failed as expected: 20 front tests, 1 unit test and 3 e2e tests of the back app.

Run on 2026-12-23 in the cloud container (Node.js 26.14.0, pnpm 12.29.0, PostgreSQL 18):

| Command                            | Result                             |
| ---------------------------------- | ---------------------------------- |
| `pnpm --filter back test`          | 310 tests pass                     |
| `pnpm --filter back test:e2e`      | 59 tests pass                      |
| `pnpm --filter back test:db`       | 190 tests pass                     |
| `pnpm --filter front test`         | 62 files, 276 tests pass           |
| `pnpm --filter front test:journey` | 12 tests pass                      |
| `pnpm lint`                        | 0 errors, 0 warnings               |
| `pnpm build`                       | 3 tasks pass                       |
| `pnpm security:check`              | 0 errors, 16 review hits as before |

Check by hand in Chromium with `pnpm dev`: the button opens `/settings` with the name `Developer`, and `app_user` has 1 row. With a stopped back app, `/` opens with the link `Sign in`, and `/vacancies` shows the error screen below its header after 5 seconds.

Found during the work: `getOptionalSession()` catches only an `ApiError`, because Next.js throws its own errors in `cookies()`. The header of the protected pages also uses it, so the error screen keeps the navigation.
