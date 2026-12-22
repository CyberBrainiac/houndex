# Tasks — 261222-0658 Scrape status page

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name. The guard of the page has its tests in change `261222-0652`.

- [ ] `apps/front/src/features/scrape-status/scrape-status-view.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirements: "Scrape status page", "New load of the scrape status". Mock `getScrapeStatus()`. Use the fake timers of Vitest for the 30 seconds.

Run the tests. They must fail for the expected reason: the new files do not exist.

## 2. Code (step 5)

- [ ] `apps/front/src/lib/demo/demo-data.ts`, `demo-store.ts` — the scrape status of the demo.
- [ ] `apps/front/src/features/scrape-status/scrape-status.api.ts` (NEW) — `getScrapeStatus()` (SS1).
- [ ] `apps/front/src/features/scrape-status/scrape-status-view.tsx` (NEW) — `ScrapeStatusView` (SS2–SS4).
- [ ] `apps/front/src/app/(protected)/admin/scrape-status/page.tsx` — render `ScrapeStatusView` below the heading.
- [ ] At the archive (README §9): make `openspec/specs/admin-pages/spec.md`.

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
