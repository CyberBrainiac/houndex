# Tasks — 261222-0652 Page skeleton

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `packages/shared/src/utils/number.spec.ts` (NEW) — Requirement: "ID from a text".
- [x] `apps/front/src/app/pages.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirements: "Title and heading of each page", "Guard of each protected page", "Wrong ID in an address", "Placeholder of the legal pages". Also the scenario "Protected part has its own error files" of "Pages of errors keep the navigation". Loop over `ROUTE_ACCESS`, import each `page.tsx` and call it with `params` `{ id: '1' }`. Render inside `Providers`.
- [x] `apps/front/src/components/nav-links.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirement: "Active item of a navigation". Mock `usePathname()`.
- [x] `apps/front/src/app/(protected)/layout.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirements: "Main navigation", "Demo notice", "No index of the protected pages".
- [x] `apps/front/src/app/(public)/layout.spec.tsx` (NEW) and `apps/front/src/app/(public)/page.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirements: "Public header and footer", "Home page".
- [x] `apps/front/journey/pages.journey.ts` (NEW) — the scenarios with `(journey)`.

Run the tests. They must fail for the expected reason: the pages, the layouts and `parseId()` do not exist.

## 2. Code (step 5)

- [x] `packages/shared/src/utils/number.ts` (NEW), `packages/shared/src/index.ts` — `parseId()` (PS5).
- [x] `docs/general-utility.md` §4.2 — the row of `parseId(text)`.
- [x] `apps/front/src/lib/routes.ts` — the rows of `design.md` §2 in `ROUTE_ACCESS`, and all paths in `paths` (PS1, PS7).
- [x] `apps/front/src/app/layout.tsx` — the title template and the description of Houndex (PS6).
- [x] `apps/front/src/components/nav-links.tsx` (NEW) — `NavLinks` (PS3).
- [x] `apps/front/src/app/(public)/layout.tsx` (NEW) — header and footer (PS2).
- [x] `apps/front/src/app/page.tsx` → `apps/front/src/app/(public)/page.tsx` — the home page (`design.md` §4.2). Delete the SVG files of the template in `apps/front/public/`.
- [x] `apps/front/src/app/(public)/privacy/page.tsx`, `terms/page.tsx` (NEW) — the placeholder (PS8).
- [x] `apps/front/src/app/(public)/sign-in/page.tsx` — `metadata.title` (PS6).
- [x] `apps/front/src/app/(protected)/layout.tsx`, `error.tsx`, `not-found.tsx` (NEW) — navigation, notice, sign-out (PS2, PS4, PS6).
- [x] `apps/front/src/app/(protected)/**/page.tsx` (NEW) — the 10 pages of `design.md` §2 with the pattern of §4.1 (PS1, PS9, PS10).
- [x] `apps/front/src/app/(protected)/settings/layout.tsx` (NEW) — the settings navigation (PS3).
- [x] `openspec/project.md` §3 and §5 — the route groups, `src/features/` and the page pattern.
- [x] `docs/design-system/README.md` "Not synced" — remove the line about the template page.
- [x] `docs/frontend-error-handling.md` §5.3 — the error files of `(protected)`.
- [x] At the archive (README §9): make `openspec/specs/front-pages/spec.md`, and add the requirement to `openspec/specs/shared-helpers/spec.md`.

## 3. Checks

```bash
pnpm --filter @repo/shared test
```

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
pnpm helpers:check
```

```bash
pnpm security:check
```

## 4. Results

Step 4 (before the code): 6 test files failed. 5 front files did not find their pages, layouts or components, and `parseId` was not a function in `number.spec.ts`.

Step 5 (after the code):

- `pnpm --filter @repo/shared test`: 51 of 51 tests passed.
- `pnpm --filter front test`: 182 of 182 tests passed.
- `pnpm --filter front test:journey --trace off`: 10 of 10 tests passed with `CSP_MODE=enforce`.
- `pnpm build`, `pnpm lint`, `pnpm helpers:check` and `pnpm security:check` passed.
