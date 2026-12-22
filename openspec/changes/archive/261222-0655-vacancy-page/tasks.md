# Tasks — 261222-0655 Vacancy page and statuses

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name. Each test starts with `resetDemoStore()` and renders inside `Providers`.

- [x] `apps/front/src/features/vacancies/vacancies.api.spec.ts` — Requirement: "Data of one vacancy".
- [x] `apps/front/src/features/vacancies/vacancy-details.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirements: "Vacancy page", "First visit of a vacancy".
- [x] `apps/front/src/features/vacancies/status-control.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirement: "Status control".
- [x] `apps/front/src/features/vacancies/vacancy-feed.spec.tsx` — Requirement: "Button that hides a vacancy".
- [x] `apps/front/journey/vacancies.journey.ts` — the scenario with `(journey)`.

Run the tests. They must fail for the expected reason: the new functions and components do not exist.

## 2. Code (step 5)

- [x] `apps/front/src/features/vacancies/vacancy.ts` — `VacancyDetailsData`, `ChosenStatus`.
- [x] `apps/front/src/lib/demo/demo-data.ts` — a description of 3 lines or more for each vacancy, and an HR email for some.
- [x] `apps/front/src/features/vacancies/vacancies.api.ts` — `getVacancy()`, `setVacancyStatus()` (VP7).
- [x] `apps/front/src/features/vacancies/use-set-status.ts` (NEW) — `useSetStatus()` (VP5).
- [x] `apps/front/src/features/vacancies/status-control.tsx` (NEW) — `StatusControl` (VP4).
- [x] `apps/front/src/features/vacancies/vacancy-details.tsx` (NEW) — `VacancyDetails` (VP1–VP3, VP7).
- [x] `apps/front/src/features/vacancies/not-interested-button.tsx` (NEW), `vacancy-card.tsx` — the button (VP6).
- [x] `apps/front/src/app/(protected)/vacancies/[id]/page.tsx` — render `VacancyDetails`, which has the `main` and the `h1` (VP1).
- [x] At the archive (README §9): add the requirements to `openspec/specs/vacancy-pages/spec.md`.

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

## 4. Results

Step 4 (before the code): 4 test files failed. 2 files did not find `vacancy-details.tsx`, `getVacancy` was not a function, and no card had the button `Not interested`.

Step 5 (after the code):

- `pnpm --filter front test`: 241 of 241 tests passed.
- `pnpm --filter front test:journey --trace off`: 12 of 12 tests passed.
- `pnpm build` and `pnpm lint` passed.
