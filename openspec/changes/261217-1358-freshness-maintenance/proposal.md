# 261217-1358 — Vacancy freshness and daily maintenance

Status: Implemented
Type: Feature
Depends on: 261217-1330 (`scrape_snapshot`), 261217-1337 (`vacancy_posting`), 261217-1354 (candidate window)
Decisions: FM1–FM4 (`design.md` §1)

## Description

A vacancy is fresh for 14 days after its last update on the site, or after its publication when the site gives no update date (MVP-04). All parts of the scraper use one rule and one constant for it, and the database has an index for the feed that shows only fresh vacancies. A daily job at 03:00 Kyiv time deletes the page snapshots that are older than 30 days.
Today each part has its own 14-day number, and the snapshots are never deleted.

## What changes

- NEW `freshness.ts` with `FRESH_DAYS`, `freshSince()`, `isFreshPosting()` and the SQL condition; the earlier scraper changes use it (FM1, FM2).
- NEW expression index for the fresh postings (FM2).
- NEW `DailyMaintenanceJob` that deletes the old snapshots (FM3).
- The closing check waits for the user statuses of MVP-10 (FM4).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Endpoints | No change                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Files     | NEW `apps/back/src/vacancy/freshness.ts`, NEW migration `apps/back/prisma/migrations/<timestamp>_vacancy_fresh_index/` (`migration.sql`, `down.sql`), NEW `apps/back/src/scrape/daily-maintenance.job.ts`, `apps/back/src/worker.module.ts`, `apps/back/prisma/schema.prisma` (comment), `apps/back/src/scrape/engine/stop-rules.ts`, `apps/back/src/vacancy/ingest.service.ts`, `apps/back/src/scrape/sites/happymonday/happymonday.adapter.ts` |
| Tests     | NEW `apps/back/src/vacancy/freshness.spec.ts`, NEW `apps/back/test/freshness.db-spec.ts`, NEW `apps/back/test/daily-maintenance.db-spec.ts`                                                                                                                                                                                                                                                                                                      |
| Docs      | `openspec/README.md` §10, `docs/scraper-architecture.md` §5.3, §6.3 and §13                                                                                                                                                                                                                                                                                                                                                                      |
| Database  | NEW index `vacancy_posting_fresh_idx`                                                                                                                                                                                                                                                                                                                                                                                                            |
| Front app | No change                                                                                                                                                                                                                                                                                                                                                                                                                                        |

## Validation

- [x] 1. Requirements and scenarios — capability `vacancy-freshness` (NEW): 2 ADDED requirements, 5 scenarios. Capability `scrape-maintenance` (NEW): 2 ADDED requirements, 4 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `scrape_snapshot` (change `261217-1330`), `vacancy_posting` (change `261217-1337`), `stop-rules.ts` (change `261217-1331`), the Happy Monday adapter (change `261217-1338`) and `JobHandler` (change `261217-1319`) exist in those changes. `freshness.ts`, the index and `DailyMaintenanceJob` are marked NEW.
- [x] 3. No conflict — the earlier changes keep their behavior; only the source of the number 14 changes. No requirement is modified.
- [x] 4. Decisions — FM1: "Fresh posting". FM2: "Fresh posting" (SQL scenario), "Freshness index". FM3: "Daily maintenance schedule", "Old snapshots are deleted". FM4: the doc update.
- [x] 5. Tests — unit tests of the rule; database tests of the SQL condition, the index and the job. No `(journey)` mark.
- [x] 6. Migration — one migration with `migration.sql` (`CREATE INDEX IF NOT EXISTS`) and `down.sql` (rule of change `261217-1318`, DB8).
- [x] 7. Writing rules — no banned word, active voice, present tense. "Fresh vacancy" is in the glossary task.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261217-1358` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — not necessary: no endpoint, Server Action or page. The time goes to SQL as a parameter (SEC-03.1).
- [x] 12. Helpers — no new shared helper: the rule knows the vacancy feature.
