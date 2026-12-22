# Tasks — 261222-0653 Search request pages

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name. Each test of a component starts with `resetDemoStore()` and renders inside `Providers`. Mock `useRouter()` of `next/navigation`.

- [ ] `apps/front/src/lib/demo/demo-store.spec.ts` (NEW) — `// @vitest-environment jsdom`. Requirement: "Demo store" (except "No demo store on the Next server").
- [ ] `apps/front/src/lib/demo/demo-store.server.spec.ts` (NEW) — environment `node`. Scenario: "No demo store on the Next server".
- [ ] `apps/front/src/components/confirm-button.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirement: "Second question before a delete".
- [ ] `apps/front/src/features/search-requests/search-request.spec.ts` (NEW) — Requirement: "Checks of the search request form".
- [ ] `apps/front/src/features/search-requests/search-request-list.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirements: "List of search requests", "Deletion of a search request".
- [ ] `apps/front/src/features/search-requests/new-search-request.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirement: "New search request".
- [ ] `apps/front/src/features/search-requests/edit-search-request.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirement: "Edit of a search request".

Run the tests. They must fail for the expected reason: the new files do not exist.

## 2. Code (step 5)

- [ ] `apps/front/src/lib/demo/demo-data.ts`, `demo-store.ts`, `demo-error.ts` (NEW) — the store and its data (SP1, SP2, `design.md` §2).
- [ ] `apps/front/src/components/confirm-button.tsx` (NEW) — `ConfirmButton` (SP9).
- [ ] `apps/front/src/features/search-requests/search-request.ts` (NEW) — types, limits, `parseSearchRequestForm()` (SP5, SP8).
- [ ] `apps/front/src/features/search-requests/search-requests.api.ts` (NEW) — the data functions (SP3). `createSearchRequest()` refuses a third search request with `BAD_REQUEST` and the text of the limit.
- [ ] `apps/front/src/features/search-requests/*.tsx` (NEW) — the 4 components (SP4, SP6, SP7, SP10).
- [ ] `apps/front/src/app/(protected)/search-requests/page.tsx`, `new/page.tsx`, `[id]/page.tsx` — render the components below the heading.
- [ ] `openspec/project.md` §3 — the rows `apps/front/src/features/` (with the rule of the data functions, SP3) and `apps/front/src/lib/demo/`.
- [ ] At the archive (README §9): make `openspec/specs/search-request-pages/spec.md` and `openspec/specs/front-demo-data/spec.md`.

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
