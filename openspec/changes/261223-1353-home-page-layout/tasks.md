# Tasks — 261223-1353 Home page layout

## 1. Unit tests (step 4)

Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/front/src/app/(public)/page.spec.tsx` — Requirements: "Home page", "Parts of the home page", "Template of a vacancy card", "Benefits of Houndex", "Template of the application list".
- [x] `apps/front/src/components/carousel.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirement: "Carousel".
- [x] `apps/front/src/app/pages.spec.tsx` — the first heading of `/` in the page list.
- [x] `apps/front/journey/home.journey.ts` (NEW) — Requirement: "Home page on each screen", and the scenarios of "Carousel" with `(journey)`.

Run the tests. They must fail for the expected reason: the page has the old heading and no parts.

## 2. Code (step 5)

- [x] `apps/front/package.json`, `pnpm-lock.yaml` — `react-icons` (HL9). Check the package first (SEC-06.1).
- [x] `apps/front/src/components/carousel.tsx` (NEW) — HL4, HL7 (`design.md` §3).
- [x] `apps/front/src/features/home/home-content.ts` (NEW) — the texts of the canvas (HL1).
- [x] `apps/front/src/features/home/template-card.tsx` (NEW) — HL2.
- [x] `apps/front/src/features/home/template-applications.tsx` (NEW) — HL8.
- [x] `apps/front/src/app/(public)/page.tsx` — the parts in the order of `design.md` §2 (HL1, HL3, HL5, HL6, HL10).
- [x] `apps/front/src/features/home/home-parts.tsx`, `home-styles.ts` (NEW) — the parts between the introduction and the price, and their class lists.
- [x] `apps/front/src/components/dog-picture.tsx`, `apps/front/public/illustrations/happy-dog-found.webp` (NEW) — the picture of the last part, and the width of a picture.
- [x] `docs/design-system/README.md` "Differences from the code" — remove the row of the home page and `Carousel`.
- [x] `openspec/project.md` §3 — the folder `apps/front/src/features/home/`.
- [x] `openspec/README.md` §10 — the terms "Template card" and "Carousel".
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

- [x] Look at the page in the browser at 1280px, 834px and 390px, in the light and the dark theme.

## 4. Results

- Step 4: the new tests failed for the expected reason: the page had the old heading and no parts. "No horizontal scroll" passed also with the old page, because it only prevents a later defect.
- Step 5: 292 unit tests and 22 journey tests of the front app pass. `pnpm build`, `pnpm lint` and `pnpm security:check` pass.
- Browser: `/` at 1280px, 834px and 390px in the light theme, at 1280px and 390px in the dark theme, and at 1920px, 1024px, 768px and 320px for the edges of the layout.
