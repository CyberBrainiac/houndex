# Tasks — 261222-0651 Page access

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name. Mock `next/headers` and `next/navigation` with `vi.mock()`. The mocks of `redirect()` and `notFound()` throw, as the real functions do.

- [x] `apps/front/src/lib/routes.spec.ts` (NEW) — environment `node`. Requirement: "Access level of each page". Find the files with `globSync()` of `node:fs`. Remove the route groups, for example `(public)`, from the path.
- [x] `apps/front/src/lib/session/session.spec.ts` (NEW) — Requirement: "Demo session".
- [x] `apps/front/src/lib/session/guard.spec.ts` (NEW) — Requirements: "Protected page guard", "Admin page guard".
- [x] `apps/front/src/lib/session/sign-in-target.spec.ts` (NEW) — Requirement: "Target after the sign-in".
- [x] `apps/front/src/lib/session/actions.spec.ts` (NEW) — Requirements: "Start of a demo session", "Sign-out" (scenario "Sign-out deletes the session").
- [x] `apps/front/src/app/(public)/sign-in/page.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirement: "Sign-in page". Call `await SignInPage({ searchParams })`, then render the result.
- [x] `apps/front/src/components/sign-out-button.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirement: "Sign-out" (scenario "Sign-out clears the loaded data").
- [x] `apps/front/src/lib/env.spec.ts` — Requirement: "Demo mode switch".

Run the tests. They must fail for the expected reason: the new files do not exist, and `parseFrontEnv()` does not know `DEMO_MODE`.

## 2. Code (step 5)

- [x] `apps/front/src/lib/env.ts` — `DEMO_MODE?: 'true'` in `FrontEnv` and in the schema (PA5).
- [x] `apps/front/.env.example` — `DEMO_MODE=true` with a comment: demo data only, no value in production.
- [x] `apps/front/src/test/server-only.ts` (NEW) and `apps/front/vitest.config.ts` — the alias of `server-only` (PA11).
- [x] `apps/front/playwright.config.ts` — `DEMO_MODE: 'true'` in `webServer.env`.
- [x] `apps/front/src/lib/routes.ts` (NEW) — `RouteAccess`, `ROUTE_ACCESS`, `paths` (PA1, `design.md` §2).
- [x] `apps/front/src/lib/session/session.ts` (NEW) — `Session`, `DEMO_COOKIE`, `getSession()` (PA2, PA5, PA6).
- [x] `apps/front/src/lib/session/guard.ts` (NEW) — `requireSession()`, `requireAdmin()` (PA3, PA4).
- [x] `apps/front/src/lib/session/sign-in-target.ts` (NEW) — `signInTarget()` (PA8).
- [x] `apps/front/src/lib/session/actions.ts` (NEW) — `startDemoSession()`, `endSession()` (PA6, PA9).
- [x] `apps/front/src/app/(public)/sign-in/page.tsx` (NEW) — the sign-in page. Add no `loading.tsx` (PA10).
- [x] `apps/front/src/components/sign-out-button.tsx` (NEW) — `SignOutButton` (PA9).
- [x] `openspec/project.md` §3 — the rows `apps/front/src/lib/routes.ts` and `apps/front/src/lib/session/`.
- [x] `openspec/project.md` §5 — in the row "Page (route)": add the page to `ROUTE_ACCESS`, and call `requireSession()` or `requireAdmin()` first in a protected page.
- [x] `openspec/project.md` §8 — the env variable `DEMO_MODE`.
- [ ] At the archive (README §9): make `openspec/specs/front-access/spec.md` and add the requirement to `openspec/specs/front-config/spec.md`.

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

Step 4 (before the code): 8 test files failed. 7 files did not find their module, and `env.spec.ts` failed because `parseFrontEnv()` did not know `DEMO_MODE`.

Step 5 (after the code):

- `pnpm --filter front test`: 164 of 164 tests passed.
- `pnpm build`, `pnpm lint` and `pnpm security:check` passed.
