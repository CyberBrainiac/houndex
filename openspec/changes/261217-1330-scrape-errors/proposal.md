# 261217-1330 — Scrape response classes, retries and snapshots

Status: Implemented
Type: Feature
Depends on: 261217-1325 (`scrape_run`, `scrape_cycle`, `error_kind`)
Decisions: SE1–SE7 (`design.md` §1)

## Description

The scraper tells what each response of a site means: data, a missing page, an overload, a server error or a block. It retries only the errors that a retry can fix, slows down when a site says that it is overloaded, and never retries a block. It saves the page of a block or a changed layout, so the developer can see what the site sent.
Today `safeFetch()` gives only the raw response or a refusal. A retry of each failure would add load on a site that blocks us or that changed its layout.

## What changes

- NEW `ScrapeError` with the kinds of `design.md` §2 (SE1).
- NEW `classifyResponse()` with the fixed order of checks of `design.md` §3 (SE2).
- NEW `toScrapeError()` for the errors of `safeFetch()` (SE3).
- NEW `ScrapeFetcher`: retries with growing delays, `Retry-After`, a retry budget and a pace after an overload (SE4–SE6).
- NEW table `scrape_snapshot` and NEW `SnapshotService` (SE7).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                                                                                    |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                                                                                                                                                                                                                                                                |
| Files     | `apps/back/prisma/schema.prisma`, NEW migration `<timestamp>_scrape_snapshot` (`migration.sql`, `down.sql`), NEW `apps/back/src/scrape/errors/` (`scrape.error.ts`, `classify-response.ts`, `to-scrape-error.ts`), NEW `apps/back/src/scrape/scrape-fetcher.ts`, NEW `apps/back/src/scrape/snapshot.service.ts`, `apps/back/src/scrape/scrape.module.ts` |
| Tests     | NEW `apps/back/src/scrape/errors/classify-response.spec.ts`, NEW `apps/back/src/scrape/errors/to-scrape-error.spec.ts`, NEW `apps/back/src/scrape/scrape-fetcher.spec.ts`, NEW `apps/back/test/snapshot.db-spec.ts`                                                                                                                                      |
| Docs      | `openspec/README.md` §10, `docs/scraper-architecture.md` §8                                                                                                                                                                                                                                                                                              |
| Database  | NEW table `scrape_snapshot`                                                                                                                                                                                                                                                                                                                              |
| Front app | No change                                                                                                                                                                                                                                                                                                                                                |

## Validation

- [x] 1. Requirements and scenarios — capability `scrape-errors` (NEW): 8 ADDED requirements, 24 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `safeFetch()`, `OutboundRequestError`, `parseRetryAfter()` and `wait()` exist. `scrape_run` and `scrape_cycle` come from change `261217-1325`. The error class, the functions, `ScrapeFetcher`, `SnapshotService` and the table are marked NEW.
- [x] 3. No conflict — change `261217-1325` SR9 reads `kind`; this change gives its values and modifies no requirement.
- [x] 4. Decisions — SE1–SE3: "Block response", "Status classes", "Content type check", "Errors of the request". SE4: "Request retries". SE5: "Retry budget". SE6: "Pace after an overload". SE7: "Snapshot of a bad response".
- [x] 5. Tests — unit tests with a fake `safeFetch()` and fake timers check the classes, the waits, the budget and the pace. A database test checks the snapshots. No `(journey)` mark.
- [x] 6. Migration — one migration with `migration.sql` and `down.sql` (rule DB8 of change `261217-1318`).
- [x] 7. Writing rules — no banned word, active voice, present tense. New terms "Scrape error", "Block", "Retry budget", "Pace", "Snapshot" are in the glossary task.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261217-1330` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram. The order of the checks is a table (`design.md` §3).
- [x] 11. Security scenarios — not necessary: no endpoint, Server Action or page. The snapshot drops the cookies (SEC-10.6).
- [x] 12. Helpers — `parseRetryAfter()` and `wait()` of `@repo/shared` are reused. The change adds no helper.
