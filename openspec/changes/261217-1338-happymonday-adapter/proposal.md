# 261217-1338 — Happy Monday adapter

Status: Implemented
Type: Feature
Depends on: 261217-1331 (`SiteAdapter`, `PostingDraft`, feed mode), 261217-1337 (`matchFeed()`)
Decisions: HM1–HM8 (`design.md` §1)

## Description

The scraper reads the IT vacancies of Happy Monday from the official feed for aggregators. Each run reads only the vacancies that changed since the last run, and the system finds the vacancies of each keyword locally. Each vacancy keeps the link to its page on Happy Monday, as the feed rules require.
Today no site adapter exists, so the scrape jobs read no site.

## What changes

- NEW `HappyMondayAdapter` in feed mode, with its host and pace in `ALLOWED_HOSTS` (HM1).
- The feed request of the IT group with `since`, 100 vacancies on a page (HM2).
- The parse of a feed page and of a card, and the conversion to the common vacancy shape (HM3–HM5, HM7).
- NEW helper `htmlToText()` and NEW dependency `cheerio` (HM6).
- NEW test fixtures of the feed (HM8).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                     |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                                                                                                                                                                                                 |
| Files     | NEW `apps/back/src/scrape/sites/happymonday/` (`happymonday.adapter.ts`, `happymonday.schema.ts`, `fixtures/`), NEW `apps/back/src/common/html.ts`, `apps/back/src/common/outbound/allowed-hosts.ts`, `apps/back/src/scrape/scrape.module.ts`, `apps/back/package.json`, `pnpm-lock.yaml` |
| Tests     | NEW `apps/back/src/scrape/sites/happymonday/happymonday.adapter.spec.ts`, NEW `apps/back/src/common/html.spec.ts`                                                                                                                                                                         |
| Docs      | `docs/general-utility.md` §4.1, `docs/houndex-bot.md` (site list), `docs/scraper-architecture.md` §4                                                                                                                                                                                      |
| Database  | No change                                                                                                                                                                                                                                                                                 |
| Front app | No change                                                                                                                                                                                                                                                                                 |

## Validation

- [x] 1. Requirements and scenarios — capability `happymonday-adapter` (NEW): 4 ADDED requirements, 10 scenarios. Capability `back-helpers` (NEW): 1 ADDED requirement, 3 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `ALLOWED_HOSTS`, `HostLimiter`, `collapseSpaces()` (change `261217-1324`), `SiteAdapter`, `postingDraftSchema`, `SITE_ADAPTERS` (change `261217-1331`) exist. The adapter, its schema, its fixtures and `html.ts` are marked NEW.
- [x] 3. No conflict — this change adds an entry to `SITE_ADAPTERS` and a host to `ALLOWED_HOSTS`; it modifies no requirement.
- [x] 4. Decisions — HM1: "Happy Monday pace". HM2: "Feed request of Happy Monday". HM3: "Feed page of Happy Monday". HM4, HM5: "Card of Happy Monday". HM6: "HTML to plain text". HM7, HM8: tasks.
- [x] 5. Tests — unit tests on the fixtures with no network. No `(journey)` mark.
- [x] 6. Migration — none.
- [x] 7. Writing rules — no banned word, active voice, present tense. No new glossary term.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261217-1338` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — not necessary: no endpoint, Server Action or page. "Script and tags are removed" checks that no HTML gets to the database. The card schema keeps only the declared fields (SEC-08.5), and the draft check of change `261217-1331` refuses a link to another host.
- [x] 12. Helpers — `collapseSpaces()` is used for the title. No listed helper converts HTML, so the change adds `htmlToText()` with its row.
