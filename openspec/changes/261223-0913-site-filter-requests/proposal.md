# 261223-0913 — Site filters in the scraper requests

Status: Implemented
Type: Feature
Depends on: 261223-0912 (`SiteFilterService`, the site filter catalog)
Decisions: FR1–FR5 (`design.md` §1)

## Description

The scraper sends the filters of a site query to Djinni and DOU with the keys that the site uses today. The keys come from the site filter catalog, so a changed key works from the next cycle with no deploy.
Today the two adapters refuse each site query that has a filter.

## What changes

- NEW `SiteFilterService.paramsOf(site, filters)`: changes the stable filters to the parameters of the site (FR1, FR2).
- The engine reads the parameters one time for each site query and gives them to the adapter (FR3).
- The adapters of Djinni and DOU add the parameters to the URL (FR4).
- `refuseFilters()` goes away (FR5).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Files     | `apps/back/src/site-filter/site-filter.service.ts`, NEW `apps/back/src/site-filter/site-params.ts`, `apps/back/src/scrape/engine/site-adapter.ts`, `apps/back/src/scrape/engine/scrape-engine.ts`, `apps/back/src/scrape/engine/test-adapter.ts`, `apps/back/src/scrape/scrape.module.ts`, `apps/back/src/scrape/sites/djinni/djinni.adapter.ts`, `apps/back/src/scrape/sites/dou/dou.adapter.ts`, deleted `apps/back/src/scrape/sites/site-filters.ts` |
| Tests     | NEW `apps/back/src/site-filter/site-params.spec.ts`, `apps/back/src/scrape/engine/scrape-engine.spec.ts`, the spec files of the two adapters                                                                                                                                                                                                                                                                                                            |
| Docs      | `docs/scraper-architecture.md` §3, §12, `docs/user-data-architecture.md`                                                                                                                                                                                                                                                                                                                                                                                |
| Database  | No change                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Front app | No change                                                                                                                                                                                                                                                                                                                                                                                                                                               |

## Validation

- [x] 1. Requirements and scenarios — `site-filter`: 1 ADDED, 4 scenarios. `scrape-engine`: 1 ADDED, 1 scenario. `djinni-adapter`: 1 MODIFIED, 3 scenarios. `dou-adapter`: 1 MODIFIED, 4 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `listRequest()`, `EngineSession`, `refuseFilters()` exist. `SiteFilterService` comes from change `261223-0912`. `toSiteParams()` and `paramsOf()` are marked NEW.
- [x] 3. No conflict — change `261223-0916` modifies another requirement of `dou-adapter`.
- [x] 4. Decisions — FR1, FR2: "Parameters of a site". FR3: "Parameters of a site query". FR4: the 2 MODIFIED requirements. FR5: the delete task.
- [x] 5. Tests — unit tests with fakes and no network. No `(journey)` mark.
- [x] 6. Migration — none.
- [x] 7. Writing rules — no banned word, active voice, present tense. The new terms are in the glossary task.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261223-0913` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — no endpoint. "Value cannot add a parameter" checks the encoding of the URL.
- [x] 12. Helpers — no new helper.
