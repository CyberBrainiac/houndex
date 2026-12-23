# Tasks — 261223-0913 Site filters in the scraper requests

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/src/site-filter/site-params.spec.ts` — "Parameters of a site".
- [x] `apps/back/src/scrape/engine/scrape-engine.spec.ts` — "Parameters of a site query".
- [x] `apps/back/src/scrape/sites/djinni/djinni.adapter.spec.ts` — "Search request of Djinni".
- [x] `apps/back/src/scrape/sites/dou/dou.adapter.spec.ts` — "Search request of DOU".

Run `pnpm --filter back test site-params scrape-engine adapter`. Expected failure: `site-params.ts` does not exist, and the adapters throw for a filter.

## 2. Code (step 5)

- [x] NEW `apps/back/src/site-filter/site-params.ts` — `SiteParam`, `toSiteParams()` (FR1, FR2).
- [x] `apps/back/src/site-filter/site-filter.service.ts` — `paramsOf(site, filters)` (FR1).
- [x] `apps/back/src/scrape/engine/site-adapter.ts` — the third argument `params` of `listRequest()` (FR3).
- [x] `apps/back/src/scrape/engine/scrape-engine.ts`, `apps/back/src/scrape/scrape.module.ts` — inject `SiteFilterService`, read the parameters before the page loop (FR3).
- [x] The adapters of `djinni` and `dou`, and `engine/test-adapter.ts` — append the parameters (FR4).
- [x] Delete `apps/back/src/scrape/sites/site-filters.ts` (FR5).
- [x] `docs/scraper-architecture.md` — the two lines "Filters of … come with the search requests of the users" of the sites, and the steps "To connect a new site".
- [x] `openspec/README.md` §10 — the term "Site parameter" with `(NEW in change 261223-0913)`.
- [x] At the archive (README §9): merge the deltas into `site-filter`, `djinni-adapter`, `dou-adapter` and `scrape-engine`.

## 3. Checks

```bash
pnpm --filter back test
```

```bash
pnpm --filter back test:db
```

```bash
pnpm lint
```

```bash
pnpm build
```

```bash
pnpm security:check
```

## 4. Results

- Tests before the code: 3 tests and the file `site-params.spec.ts` failed for the expected reason. "Value cannot add a parameter" passed, because the adapter ignored the parameters.
- Tests after the code: shared 53, back 302, e2e 57, database 116, scripts 47. All pass.
- `pnpm lint`: 0 warnings, 0 errors. `pnpm build`: pass. `pnpm security:check`: 0 errors, 16 review hits (the same as before). `pnpm helpers:check`: 0 errors.
- Real check on 2026-12-23 with the keyword `react` and 3 requests through the engine: `exp_level` `2y` and `3y` of Djinni gave 27 vacancies on 2 pages, all with 2 or 3 years of experience. `exp` `1-3` of DOU gave 4 vacancies.
- The test `scrape-engine.db-spec.ts` gives the new argument to `ScrapeEngine`.
