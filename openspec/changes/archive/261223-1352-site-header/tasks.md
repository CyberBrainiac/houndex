# Tasks — 261223-1352 Site header

## 1. Unit tests (step 4)

Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/front/src/components/header-menu.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirement: "Open and close of a header menu".
- [x] `apps/front/src/app/(public)/layout.spec.tsx` — Requirement: "Public header and footer".
- [x] `apps/front/src/app/(app)/(protected)/layout.spec.tsx` — Requirements: "Main navigation", "Account menu".
- [x] `apps/front/src/app/pages.spec.tsx` — Requirement: "Pages of errors have no header". Remove the requirement "Pages of errors keep the navigation".
- [x] `apps/front/journey/header.journey.ts` (NEW) — Requirements: "Menu on a narrow screen", "Fields of the session in the header".
- [x] `apps/front/journey/pages.journey.ts` — the scenarios "Sign-out closes the protected pages" and "Not found page of a protected address has no header".

Run the tests. They must fail for the expected reason: the header has no account menu, and the error pages keep the header.

## 2. Code (step 5)

- [x] `apps/front/src/components/header-menu.tsx` (NEW) — SH5.
- [x] `apps/front/src/components/site-header.tsx` (NEW) — SH1–SH4, SH8, SH9.
- [x] `apps/front/src/components/nav-links.tsx`, `sign-out-button.tsx`, `styles.ts` — the height of 44px (`design.md` §2).
- [x] `apps/front/src/lib/routes.ts` — `SOURCE_CODE_URL` (SH7).
- [x] `apps/front/src/app/(public)/layout.tsx`, `apps/front/src/app/(app)/(protected)/layout.tsx` — render `SiteHeader`. The footer gets `Source code` (SH1, SH7).
- [x] Delete `apps/front/src/app/(protected)/error.tsx` and `apps/front/src/app/(protected)/not-found.tsx`, and move the folder `(protected)` into `(app)` (SH6).
- [x] `docs/frontend-error-handling.md` §5 — the row "An error or a `notFound()` of a protected page" (SH6).
- [x] `docs/design-system/README.md` "Differences from the code" — remove the row of `SiteHeader`.
- [x] `openspec/project.md` §3 — the row `apps/front/src/components/`.
- [x] `openspec/README.md` §10 — the term "Account menu".

## 3. Checks

```bash
pnpm --filter front test
```

```bash
pnpm --filter front test:journey --trace off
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

- [x] Look at the header in the browser at 1280px, 834px and 390px, in the light and the dark theme.

## 4. Results

- Step 4: the new tests failed for the expected reason: the layouts had the old headers, and `(protected)` had its error files.
- Step 5: 292 unit tests and 22 journey tests of the front app pass. `pnpm build`, `pnpm lint` and `pnpm security:check` pass.
- The journey test of the not found page showed the header after the two error files were deleted. The new route group `(app)` corrects it (SH6).
- Browser: the header, the menus and the not found page at 1280px, 834px and 390px, in the light and the dark theme (834px in the light theme only).
- After the merge with change `261223-1514`: the header, `/` and the tests use `getOptionalSession()` and the mock back app.
