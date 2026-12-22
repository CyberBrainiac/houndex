# Tasks — 261222-1403 Design components

## 1. Unit tests (step 4)

Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/front/src/components/cta-button.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirement: "Call to action".
- [x] `apps/front/src/components/paw-trail.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirement: "Success trail".
- [x] `apps/front/src/components/error-screen.spec.tsx`, `apps/front/src/app/not-found.spec.tsx` — Requirement: "Dog pictures of the error screens".
- [x] `apps/front/journey/design.journey.ts` (NEW) — the scenarios with `(journey)`.

Run the tests. They must fail for the expected reason: the new components and pictures do not exist.

## 2. Code (step 5)

- [x] `apps/front/src/app/globals.css` — the font, the focus ring, the color of `PawTrail`, the 2 animations and their stop for reduced motion (DC1–DC3).
- [x] `apps/front/src/components/paw.tsx`, `cta-button.tsx`, `paw-trail.tsx` (NEW) — DC3–DC5.
- [x] `apps/front/public/illustrations/*.webp`, `apps/front/src/components/dog-picture.tsx` (NEW) — DC6.
- [x] `apps/front/src/components/styles.ts` (NEW) — the class lists (DC8).
- [x] `apps/front/src/components/error-block.tsx`, `error-screen.tsx`, `apps/front/src/app/not-found.tsx` — the design of the template (DC6, DC7).
- [x] `docs/design-system/README.md` — remove the rows of "Differences from the code" that the code has now, and name `CtaLink`, `DogPicture` and `styles.ts`.
- [x] `openspec/project.md` §3 — the row `apps/front/src/components/`.
- [x] `openspec/README.md` §10 — the term CTA.
- [x] At the archive (README §9): make `openspec/specs/front-design/spec.md`.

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

Step 4 (before the code): 4 test files failed. `cta-button.spec.tsx` and `paw-trail.spec.tsx` did not find their components. The 2 picture scenarios found no `img`.

Step 5 (after the code):

- `pnpm --filter front test`: 140 of 140 tests passed.
- `pnpm --filter front test:journey --trace off`: 5 of 5 tests passed with `CSP_MODE=enforce`.
- `pnpm build` and `pnpm lint` passed.
