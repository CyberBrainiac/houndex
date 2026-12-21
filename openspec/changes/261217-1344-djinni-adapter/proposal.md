# 261217-1344 — Djinni adapter

Status: Implemented
Type: Feature
Depends on: 261217-1331 (`SiteAdapter`, `PostingDraft`), 261217-1337 (vacancy tables), 261217-1338 (cheerio)
Decisions: DJ1–DJ9 (`design.md` §1)

## Description

The scraper finds the Djinni vacancies of each keyword with the search of the site, page by page, until the vacancies are older than 14 days. It reads each vacancy from the structured data (JSON-LD) of the result page: the full text, the company, the exact salary when the vacancy gives it, and the experience.
Today the scrape jobs read no Djinni vacancy.

## What changes

- NEW `DjinniAdapter` in search mode with its host and pace in `ALLOWED_HOSTS` (DJ1).
- The search request with the keyword and the page; a filter is refused until the filter table of Djinni exists (DJ2, DJ3).
- The parse of the JSON-LD of the result page, and the conversion to the common vacancy shape (DJ4–DJ8).
- NEW helper `parseKyivDateTime()` in `@repo/shared` (DJ6).
- NEW test fixtures of the result pages (DJ9).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                         |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                                                                                                                                                                                                     |
| Files     | NEW `apps/back/src/scrape/sites/djinni/` (`djinni.adapter.ts`, `djinni.schema.ts`, `fixtures/`), NEW `packages/shared/src/utils/date.ts`, `packages/shared/src/index.ts`, `apps/back/src/common/outbound/allowed-hosts.ts`, `apps/back/src/scrape/scrape.module.ts`, `apps/back/.env.example` |
| Tests     | NEW `apps/back/src/scrape/sites/djinni/djinni.adapter.spec.ts`, NEW `packages/shared/src/utils/date.spec.ts`, `apps/back/src/worker-bootstrap.spec.ts`                                                                                                                                        |
| Docs      | `docs/general-utility.md` §4.3, `docs/houndex-bot.md` (site list), `docs/scraper-architecture.md` §4 and §13                                                                                                                                                                                  |
| Database  | No change                                                                                                                                                                                                                                                                                     |
| Front app | No change                                                                                                                                                                                                                                                                                     |

## Validation

- [x] 1. Requirements and scenarios — capability `djinni-adapter` (NEW): 4 ADDED requirements, 11 scenarios. Capability `shared-helpers`: 1 ADDED requirement, 3 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `ALLOWED_HOSTS`, `HostLimiter`, `collapseSpaces()` (change `261217-1324`), `SiteAdapter`, `ScrapeError` (changes `261217-1331`, `261217-1330`) and cheerio (change `261217-1338`) exist. The adapter, its files and the helper are marked NEW.
- [x] 3. No conflict — this change adds an entry to `SITE_ADAPTERS` and a host to `ALLOWED_HOSTS`. Change `261217-1343` adds another requirement to `shared-helpers` with another name.
- [x] 4. Decisions — DJ1: "Djinni pace". DJ2, DJ3: "Search request of Djinni". DJ4: "Result page of Djinni". DJ5–DJ7: "Card of Djinni". DJ6: "Kyiv local time". DJ8, DJ9: tasks and the doc update.
- [x] 5. Tests — unit tests on the fixtures with no network. No `(journey)` mark.
- [x] 6. Migration — none.
- [x] 7. Writing rules — no banned word, active voice, present tense. No new glossary term.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261217-1344` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — not necessary: no endpoint, Server Action or page. The keyword is URL-encoded. The card schema keeps only the declared fields and checks the link form (SEC-08.5).
- [x] 12. Helpers — `collapseSpaces()` is used. No listed helper reads a local time of a time zone, so the change adds `parseKyivDateTime()` with its row.
