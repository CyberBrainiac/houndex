# Tasks — 261223-1453 Warm coat look

## 1. Unit tests (step 4)

Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] `apps/front/src/app/theme.spec.ts` (NEW) — Requirement: "Tokens of the design template".
- [ ] `apps/front/src/components/cta-button.spec.tsx` — Requirement: "Call to action".
- [ ] `apps/front/src/components/error-screen.spec.tsx` — the class of the Error ID is `text-muted`.
- [ ] `apps/front/journey/design.journey.ts` — the scenarios with `(journey)`.

Run the tests. They must fail for the expected reason: the code has the gray colors and no size `large`.

## 2. Code (step 5)

- [ ] `apps/front/src/app/globals.css` — the tokens of `docs/design-system/tokens.css` (WL1, WL6).
- [ ] `apps/front/src/components/styles.ts` — the token classes and the new radii (WL2, WL5).
- [ ] `apps/front/src/components/cta-button.tsx` — WL3, WL4.
- [ ] `apps/front/src/components/nav-links.tsx`, `apps/front/src/app/(public)/layout.tsx`, `apps/front/src/app/(protected)/layout.tsx` — the token classes (WL2).
- [ ] `apps/front/src/features/scrape-status/scrape-status-view.tsx`, `apps/front/src/features/notifications/notification-settings-form.tsx` — the token classes (WL2).
- [ ] `docs/design-system/README.md` "Differences from the code" — remove the rows of this change.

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

- [ ] Look at each page in the browser at 1280px and 390px, in the light and the dark theme.

## 4. Results

No results before step 4.
