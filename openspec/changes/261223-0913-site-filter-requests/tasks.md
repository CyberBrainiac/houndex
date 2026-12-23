# Tasks — 261223-0913 Site filters in the scraper requests

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/src/site-filter/site-params.spec.ts` — "Parameters of a site".
- [x] `apps/back/src/scrape/engine/scrape-engine.spec.ts` — "Parameters of a site query".
- [x] `apps/back/src/scrape/sites/djinni/djinni.adapter.spec.ts` — "Search request of Djinni".
- [x] `apps/back/src/scrape/sites/dou/dou.adapter.spec.ts` — "Search request of DOU".

Run `pnpm --filter back test site-params scrape-engine adapter`. Expected failure: `site-params.ts` does not exist, and the adapters throw for a filter.

## 2. Code (step 5)

- [ ] NEW `apps/back/src/site-filter/site-params.ts` — `SiteParam`, `toSiteParams()` (FR1, FR2).
- [ ] `apps/back/src/site-filter/site-filter.service.ts` — `paramsOf(site, filters)` (FR1).
- [ ] `apps/back/src/scrape/engine/site-adapter.ts` — the third argument `params` of `listRequest()` (FR3).
- [ ] `apps/back/src/scrape/engine/scrape-engine.ts`, `apps/back/src/scrape/scrape.module.ts` — inject `SiteFilterService`, read the parameters before the page loop (FR3).
- [ ] The adapters of `djinni` and `dou`, and `engine/test-adapter.ts` — append the parameters (FR4).
- [ ] Delete `apps/back/src/scrape/sites/site-filters.ts` (FR5).
- [ ] `docs/scraper-architecture.md` — the two lines "Filters of … come with the search requests of the users" of the sites, and the steps "To connect a new site".
- [ ] `openspec/README.md` §10 — the term "Site parameter" with `(NEW in change 261223-0913)`.
- [ ] At the archive (README §9): merge the deltas into `site-filter`, `djinni-adapter`, `dou-adapter` and `scrape-engine`.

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
