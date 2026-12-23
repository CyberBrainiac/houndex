# Tasks — 261223-0746 Hiring stage statuses

## 1. Unit tests (step 4)

Use the data of `openspec/specs/vacancy-pages/spec.md`. Each `describe` is a requirement name, and each `it` is a scenario name. The files are in `apps/front/src/features/vacancies/`.

- [x] `status-control.spec.tsx` — Requirement: "Status control" (the options).
- [x] `feed-filter-form.spec.tsx` — Requirement: "Filter form" (scenario "Filter has all statuses").
- [x] `vacancy-feed.spec.tsx` — Requirement: "Empty feed" (the filter `offer`).
- [x] `vacancies.api.spec.ts` — Requirement: "Vacancies of the applications page" (scenario "Each hiring stage is an application").
- [x] `application-list.spec.tsx` — Requirement: "Applications page".
- [x] `apps/front/journey/vacancies.journey.ts` — Requirement: "Button that hides a vacancy" (the status `Tech interview`).

Run the tests. They must fail for the expected reason: the new statuses do not exist.

## 2. Code (step 5)

- [x] `apps/front/src/features/vacancies/vacancy.ts` — the 10 statuses in `STATUS_LABELS`, and `APPLICATION_STATUSES` (HS1, HS2, HS4).
- [x] `apps/front/src/features/vacancies/vacancies.api.ts` — `listApplications()` uses `APPLICATION_STATUSES` of `vacancy.ts` (HS4).
- [x] `apps/front/src/features/vacancies/application-list.tsx` — one section for each value of `APPLICATION_STATUSES` (HS3).
- [x] `apps/front/src/lib/demo/demo-vacancies.ts` — replace `interview` with `tech_interview` (HS2).
- [x] `openspec/README.md` §10 — the new meanings of "Vacancy status" and "Application".
- [x] At the archive (README §9): replace the requirements in `openspec/specs/vacancy-pages/spec.md`.

## 3. Checks

```bash
pnpm --filter front test
```

```bash
pnpm --filter front test:journey
```

```bash
pnpm build
```

```bash
pnpm lint
```

## 4. Results

Step 4 (before the code): 5 of 30 tests failed, because the new statuses did not exist. The scenario "Filters match no vacancy" passed before the code: no vacancy has the status `offer`.

Step 5 (after the code):

- `pnpm --filter front test`: 272 of 272 tests passed.
- `pnpm --filter front test:journey`: 12 of 12 tests passed.
- `pnpm build` and `pnpm lint` passed.
