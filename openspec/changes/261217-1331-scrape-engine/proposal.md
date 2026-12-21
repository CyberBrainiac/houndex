# 261217-1331 — Scrape engine and adapter contract

Status: Implemented
Type: Feature
Depends on: 261217-1325 (`SITE_QUERY_RUNNER`, `SCRAPER_SITES`, `last_scraped_at`), 261217-1330 (`ScrapeFetcher`, `ScrapeError`, `SnapshotService`)
Decisions: EN1–EN14 (`design.md` §1)

## Description

The scraper runs one site query of any site with the same code: it requests the result pages one after another, checks each card, requests the vacancy pages that are needed, and stops at the relevance threshold. A new site needs only an adapter that builds the requests and reads the pages of that site. A feed site is read one time in a run, and each site query finds its matches locally.
Today the scrape jobs call a runner that does nothing, so no vacancy is read.

## What changes

- NEW interface `SiteAdapter`, NEW type `PostingDraft` and its schema with the size limits and the link check (EN1, EN2).
- NEW `AdapterRegistry` with a start check of the enabled sites and their hosts (EN3).
- NEW bot identity in each request, and NEW page `docs/houndex-bot.md` (EN4).
- NEW `ScrapeEngine` binds `SITE_QUERY_RUNNER`: the page loop, the stop rules, the card check, the vacancy pages, the block and the stop between pages (EN5–EN10).
- Feed mode: one read of the feed in `prepare()`, and a local match for each site query (EN11).
- NEW port `VACANCY_SINK` with a sink that does nothing until the ingest change (EN12).
- The totals and the log events of the engine (EN13, EN14).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                           |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                                                                                                                                                                                       |
| Files     | NEW `apps/back/src/scrape/engine/` (`site-adapter.ts`, `posting-draft.ts`, `adapter-registry.ts`, `scrape-engine.ts`, `stop-rules.ts`, `vacancy-sink.ts`, `noop-vacancy-sink.ts`, `bot-identity.ts`), `apps/back/src/scrape/scrape.module.ts`, `apps/back/src/worker.module.ts` |
| Tests     | NEW `apps/back/src/scrape/engine/adapter-registry.spec.ts`, NEW `apps/back/src/scrape/engine/scrape-engine.spec.ts`, NEW `apps/back/src/scrape/engine/test-adapter.ts`, NEW fixtures `apps/back/src/scrape/engine/fixtures/`                                                    |
| Docs      | NEW `docs/houndex-bot.md`, `openspec/README.md` §10, `openspec/project.md` §4 (row "Site adapter"), `docs/scraper-architecture.md` §10                                                                                                                                          |
| Database  | No change                                                                                                                                                                                                                                                                       |
| Front app | No change                                                                                                                                                                                                                                                                       |

## Validation

- [x] 1. Requirements and scenarios — capability `scrape-engine` (NEW): 9 ADDED requirements, 20 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `safeFetch()`, `ALLOWED_HOSTS`, `APP_VERSION` exist. `SITE_QUERY_RUNNER`, `SCRAPER_SITES` (change `261217-1325`), `ScrapeFetcher`, `ScrapeError`, `SnapshotService` (change `261217-1330`) exist in those changes. The engine files, `docs/houndex-bot.md`, `TestAdapter` and the port `VACANCY_SINK` are marked NEW.
- [x] 3. No conflict — change `261217-1325` SR8 now has the run session that this change implements. No requirement of an earlier change is modified.
- [x] 4. Decisions — EN1, EN3: "Adapter registry check". EN4: "Bot identity". EN5, EN6, EN13: "Page loop". EN7: "Stop rules". EN8: "Card check". EN9: "Vacancy pages". EN10: "Block ends the site". EN6: "Stop between pages". EN11: "Feed mode". EN12: the fake sink of each scenario and the task of `NoopVacancySink`. EN2: "Card check" (draft scenario) and tasks. EN14: tasks.
- [x] 5. Tests — unit tests with `TestAdapter`, fixture pages, a fake `safeFetch()` and a fake sink check each scenario with no network. No `(journey)` mark.
- [x] 6. Migration — none.
- [x] 7. Writing rules — no banned word, active voice, present tense. New terms "Site adapter", "Posting draft", "Stop rule", "Vacancy page", "Feed mode" are in the glossary task.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261217-1331` is the only folder with this ID.
- [x] 10. Diagrams — the flowchart of `design.md` §3 follows `diagrams.md`: one start, each path ends at a terminal, `yes` first, the loop goes back up on one side.
- [x] 11. Security scenarios — not necessary: no endpoint, Server Action or page. The cards pass a zod schema before the sink (SEC-08.5), and the hosts are checked against `ALLOWED_HOSTS` (SEC-08.1).
- [x] 12. Helpers — no new helper. The date and salary normalizers come in the ingest change.
