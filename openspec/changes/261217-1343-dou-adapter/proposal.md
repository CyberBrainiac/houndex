# 261217-1343 — DOU adapter

Status: Implemented
Type: Feature
Depends on: 261217-1331 (`SiteAdapter`, `PostingDraft`), 261217-1337 (vacancy tables), 261217-1338 (`htmlToText()`, cheerio)
Decisions: DO1–DO12 (`design.md` §1)

## Description

The scraper finds the DOU vacancies of each keyword through the public RSS search of DOU. The RSS title gives the company, the salary and the cities, and the RSS text gives the full description. When DOU asks to stop, one setting turns the site off and one command deletes its data.
Today the scrape jobs read no DOU vacancy.

## What changes

- NEW `DouAdapter` in search mode with its host and pace in `ALLOWED_HOSTS` (DO1).
- The RSS search request; a filter is refused until the filter table of DOU exists (DO2, DO3).
- The parse of the RSS and of the title, and the conversion to the common vacancy shape (DO4–DO7, DO9).
- NEW helper `parseSalaryText()` in `@repo/shared` (DO8).
- NEW function and command to delete the data of a site (DO11).
- NEW test fixtures of the RSS (DO12).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Files     | NEW `apps/back/src/scrape/sites/dou/` (`dou.adapter.ts`, `dou.schema.ts`, `dou-title.ts`, `fixtures/`), NEW `apps/back/src/scrape/sites/site-filters.ts`, NEW `apps/back/src/vacancy/delete-site-data.ts`, NEW `apps/back/src/vacancy/delete-site-data.cli.ts`, NEW `packages/shared/src/utils/salary.ts`, `packages/shared/src/index.ts`, `apps/back/src/common/outbound/allowed-hosts.ts`, `apps/back/src/scrape/scrape.module.ts`, `apps/back/.env.example` |
| Tests     | NEW `apps/back/src/scrape/sites/dou/dou.adapter.spec.ts`, NEW `packages/shared/src/utils/salary.spec.ts`, NEW `apps/back/test/delete-site-data.db-spec.ts`, `apps/back/src/worker-bootstrap.spec.ts`                                                                                                                                                                                                                                                           |
| Docs      | `docs/general-utility.md` §4.2, `docs/houndex-bot.md` (site list), `docs/scraper-architecture.md` §2, §4, §12 and §13                                                                                                                                                                                                                                                                                                                                          |
| Database  | No change                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Front app | No change                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

## Validation

- [x] 1. Requirements and scenarios — capability `dou-adapter` (NEW): 5 ADDED requirements, 12 scenarios. Capability `shared-helpers`: 1 ADDED requirement, 4 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `ALLOWED_HOSTS`, `HostLimiter`, `collapseSpaces()` (change `261217-1324`), `SiteAdapter`, `ScrapeError` (changes `261217-1331`, `261217-1330`), the vacancy tables (change `261217-1337`) and `htmlToText()` (change `261217-1338`) exist. The adapter, its files, the filter check, the helper and the delete function are marked NEW. `scrape_snapshot` (change `261217-1330`) exists.
- [x] 3. No conflict — this change adds an entry to `SITE_ADAPTERS` and a host to `ALLOWED_HOSTS`; it modifies no requirement.
- [x] 4. Decisions — DO1: "DOU pace". DO2, DO3: "Search request of DOU". DO4: "RSS page of DOU". DO5–DO7: "Card of DOU". DO8: "Salary text". DO11: "Deletion of the data of a site". DO9, DO10, DO12: tasks and the doc update.
- [x] 5. Tests — unit tests on the fixtures with no network; a database test for the deletion. No `(journey)` mark.
- [x] 6. Migration — none.
- [x] 7. Writing rules — no banned word, active voice, present tense. No new glossary term.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261217-1343` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — not necessary: no endpoint, Server Action or page. The keyword is URL-encoded ("Keyword with special characters is encoded"). The card schema keeps only the declared fields and checks the link form (SEC-08.5). The delete command refuses a value that is not a site.
- [x] 12. Helpers — `collapseSpaces()` and `htmlToText()` are used. No listed helper reads a salary, so the change adds `parseSalaryText()` with its row.
