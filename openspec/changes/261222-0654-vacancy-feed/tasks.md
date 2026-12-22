# Tasks — 261222-0654 Vacancy feed page

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name. Each test of a component starts with `resetDemoStore()` and renders inside `Providers`.

- [x] `packages/shared/src/utils/date.spec.ts` — Requirement: "Kyiv date text".
- [x] `apps/front/src/features/vacancies/feed-filters.spec.ts` (NEW) — Requirement: "Filters in the address".
- [x] `apps/front/src/features/vacancies/vacancies.api.spec.ts` (NEW) — `// @vitest-environment jsdom`. Requirement: "Vacancies of the feed".
- [x] `apps/front/src/features/vacancies/vacancy-card.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirements: "Vacancy card", "Links to the original vacancy".
- [x] `apps/front/src/features/vacancies/vacancy-feed.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirements: "Feed page", "Empty feed", "Pages of the feed".
- [x] `apps/front/src/features/vacancies/feed-filter-form.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirement: "Filter form".
- [x] `apps/front/src/app/pages.spec.tsx` — scenario: "Sign-in keeps the filters (SEC-01.6)".
- [x] `apps/front/journey/vacancies.journey.ts` (NEW) — the scenario with `(journey)`.

Run the tests. They must fail for the expected reason: the new files and helpers do not exist.

## 2. Code (step 5)

- [x] `packages/shared/src/utils/date.ts`, `packages/shared/src/index.ts` — `formatKyivDate()`, `formatKyivDateTime()` (VF8).
- [x] `docs/general-utility.md` §4.3 — the 2 rows of the helpers.
- [x] `apps/front/src/features/vacancies/vacancy.ts` (NEW) — the types, the labels of the statuses and the sites (VF9).
- [x] `apps/front/src/features/vacancies/feed-filters.ts` (NEW) — `parseFeedFilters()`, `feedPath()` (VF2).
- [x] `apps/front/src/lib/demo/demo-vacancies.ts` (NEW), `demo-data.ts`, `demo-store.ts` — `vacancies` (`design.md` §2).
- [x] `apps/front/src/features/vacancies/vacancies.api.ts` (NEW) — `listVacancies()` (VF4–VF6).
- [x] `apps/front/src/features/vacancies/*.tsx` (NEW) — the 5 components (VF1, VF3, VF7).
- [x] `apps/front/src/app/(protected)/vacancies/page.tsx` — read the filters, call the guard with `feedPath(filters)`, render `VacancyFeed` (VF1).
- [ ] At the archive (README §9): make `openspec/specs/vacancy-pages/spec.md`, and add the requirement to `openspec/specs/shared-helpers/spec.md`.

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

## 4. Results

Step 4 (before the code): 5 new test files did not find their modules, `pages.spec.tsx` failed because the address had no filters, and `date.spec.ts` failed because the 2 helpers did not exist.

Step 5 (after the code):

- `pnpm --filter @repo/shared test`: 53 of 53 tests passed.
- `pnpm --filter front test`: 227 of 227 tests passed.
- `pnpm --filter front test:journey --trace off`: 11 of 11 tests passed.
- `pnpm build`, `pnpm lint` and `pnpm helpers:check` passed.
