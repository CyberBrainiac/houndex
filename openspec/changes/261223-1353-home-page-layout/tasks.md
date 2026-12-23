# Tasks — 261223-1353 Home page layout

## 1. Unit tests (step 4)

Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] `apps/front/src/app/(public)/page.spec.tsx` — Requirements: "Home page", "Parts of the home page", "Template of a vacancy card", "Benefits of Houndex", "Template of the application list".
- [ ] `apps/front/src/components/carousel.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirement: "Carousel".
- [ ] `apps/front/src/app/pages.spec.tsx` — the first heading of `/` in the page list.
- [ ] `apps/front/journey/home.journey.ts` (NEW) — Requirement: "Home page on each screen", and the scenarios of "Carousel" with `(journey)`.

Run the tests. They must fail for the expected reason: the page has the old heading and no parts.

## 2. Code (step 5)

- [ ] `apps/front/package.json`, `pnpm-lock.yaml` — `react-icons` (HL9). Check the package first (SEC-06.1).
- [ ] `apps/front/src/components/carousel.tsx` (NEW) — HL4, HL7 (`design.md` §3).
- [ ] `apps/front/src/features/home/home-content.ts` (NEW) — the texts of the canvas (HL1).
- [ ] `apps/front/src/features/home/template-card.tsx` (NEW) — HL2.
- [ ] `apps/front/src/features/home/template-applications.tsx` (NEW) — HL8.
- [ ] `apps/front/src/app/(public)/page.tsx` — the parts in the order of `design.md` §2 (HL1, HL3, HL5, HL6, HL10).
- [ ] `apps/front/src/components/styles.ts` — the class list of a part of the home page.
- [ ] `docs/design-system/README.md` "Differences from the code" — remove the row of the home page and `Carousel`.
- [ ] `openspec/project.md` §3 — the folder `apps/front/src/features/home/`.
- [ ] `openspec/README.md` §10 — the terms "Template card" and "Carousel".
- [ ] At the archive (README §9): the first heading of `/` in the page list of `openspec/specs/front-pages/spec.md` is `A good nose for IT vacancies.`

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

- [ ] Look at the page in the browser at 1280px, 834px and 390px, in the light and the dark theme.

## 4. Results

No results before step 4.
