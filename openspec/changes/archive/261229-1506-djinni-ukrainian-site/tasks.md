# Tasks — 261229-1506 Ukrainian version of Djinni

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/back/src/scrape/sites/djinni/fixtures/no-results.html` — the empty page of the Ukrainian version, with `lang="uk"`. NEW `no-results-en.html` — the content of the old file.
- [x] `apps/back/src/scrape/sites/djinni/djinni.adapter.spec.ts` — "Search request of Djinni", "Result page of Djinni", "Card of Djinni".

Run `pnpm --filter back test djinni`. Expected failure: the request has no header, and the Ukrainian empty page has `empty: false`. The scenario "Card with Ukrainian city names" passes before the code: it protects DU3.

## 2. Code (step 5)

- [x] `apps/back/src/scrape/sites/djinni/djinni.adapter.ts` — the header in `listRequest()` (DU1) and the two empty texts (DU2).
- [x] `docs/scraper-architecture.md` §4 — the header, the reason, the two empty texts and the Ukrainian city names. Remove "in English" from the `jobLocation` line.
- [x] At the archive (README §9): merge the delta into `openspec/specs/djinni-adapter/spec.md`.

## 3. Checks

```bash
pnpm --filter back test
```

```bash
pnpm lint
```

```bash
pnpm build
```

After the release, look at the first cycle on the server: the run of `djinni` is `done`, and `vacancy_posting` has Djinni rows with a Ukrainian text.

## 4. Results

The 2 scenarios "Each page asks for the Ukrainian version" and "Search with no results" failed before the code for the expected reason. After the code, the 18 tests of `djinni.adapter.spec.ts` pass. The check after the release is open.

Run on 2026-12-29 in the cloud container (Node.js 26.15.1, pnpm 12.29.0, PostgreSQL 18), with all 6 changes `261229-1506` to `261229-1511`: 401 unit tests, 277 database tests and 59 e2e tests of the back app, 329 tests of the front app and 95 tests of `scripts/` pass. `pnpm lint`, `pnpm build` and `pnpm security:check` give 0 errors. On the real site, the first page of `node.js` had 15 cards, 8 of them with a Ukrainian text, and an empty search gave `empty: true`.
