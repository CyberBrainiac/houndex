# Tasks — 261222-0656 Applications page

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name. Each test starts with `resetDemoStore()` and renders inside `Providers`.

- [ ] `apps/front/src/features/vacancies/vacancies.api.spec.ts` — Requirement: "Vacancies of the applications page".
- [ ] `apps/front/src/features/vacancies/application-list.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirement: "Applications page".

Run the tests. They must fail for the expected reason: `listApplications()` and `ApplicationList` do not exist.

## 2. Code (step 5)

- [ ] `apps/front/src/features/vacancies/vacancies.api.ts` — `listApplications()` (AP1).
- [ ] `apps/front/src/features/vacancies/application-list.tsx` (NEW) — `ApplicationList` (AP2–AP4).
- [ ] `apps/front/src/app/(protected)/applications/page.tsx` — render `ApplicationList` below the heading.
- [ ] At the archive (README §9): add the requirements to `openspec/specs/vacancy-pages/spec.md`.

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

## 4. Results

Write the results here after step 4 and step 5.
