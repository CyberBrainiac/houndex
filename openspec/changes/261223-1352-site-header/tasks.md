# Tasks — 261223-1352 Site header

## 1. Unit tests (step 4)

Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] `apps/front/src/components/header-menu.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirement: "Open and close of a header menu".
- [ ] `apps/front/src/app/(public)/layout.spec.tsx` — Requirement: "Public header and footer".
- [ ] `apps/front/src/app/(protected)/layout.spec.tsx` — Requirements: "Main navigation", "Account menu".
- [ ] `apps/front/src/app/pages.spec.tsx` — Requirement: "Pages of errors have no header". Remove the requirement "Pages of errors keep the navigation".
- [ ] `apps/front/journey/header.journey.ts` (NEW) — Requirements: "Menu on a narrow screen", "Fields of the session in the header".
- [ ] `apps/front/journey/pages.journey.ts` — the scenarios "Sign-out closes the protected pages" and "Not found page of a protected address has no header".

Run the tests. They must fail for the expected reason: the header has no account menu, and the error pages keep the header.

## 2. Code (step 5)

- [ ] `apps/front/src/components/header-menu.tsx` (NEW) — SH5.
- [ ] `apps/front/src/components/site-header.tsx` (NEW) — SH1–SH4, SH8.
- [ ] `apps/front/src/components/nav-links.tsx`, `sign-out-button.tsx` — the height of 44px (`design.md` §2).
- [ ] `apps/front/src/lib/routes.ts` — `SOURCE_CODE_URL` (SH7).
- [ ] `apps/front/src/app/(public)/layout.tsx`, `apps/front/src/app/(protected)/layout.tsx` — render `SiteHeader`. The footer gets `Source code` (SH1, SH7).
- [ ] Delete `apps/front/src/app/(protected)/error.tsx` and `apps/front/src/app/(protected)/not-found.tsx` (SH6).
- [ ] `docs/frontend-error-handling.md` §5 — the row "An error or a `notFound()` of a protected page" (SH6).
- [ ] `docs/design-system/README.md` — the header and its menus. With look B, also the new tokens (`design.md` §4).
- [ ] `openspec/project.md` §3 — the row `apps/front/src/components/`.
- [ ] `openspec/README.md` §10 — the term "Account menu".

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

- [ ] Look at the header in the browser at 1280px, 834px and 390px, in the light and the dark theme.

## 4. Results

No results before step 4.
