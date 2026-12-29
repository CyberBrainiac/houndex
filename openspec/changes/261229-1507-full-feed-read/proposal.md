# 261229-1507 — Full read of a feed in each cycle

Status: Implemented
Type: Bug fix
Depends on: none
Decisions: FF1–FF5 (`design.md` §1)

## Description

| #   | Actual behavior                                                                                                                                  | Expected behavior                                  | Risk   |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------- | ------ |
| 1   | The scraper stops after the first page of the Happy Monday feed when that page has no change. The new vacancies on the next pages are not saved. | The scraper reads all pages of the feed.           | High   |
| 2   | A run of Happy Monday shows more vacancies than the feed has: 262 in place of 242. An empty feed still shows 20.                                 | The run shows the number of vacancies in the feed. | Medium |
| 3   | A broken feed that gives no vacancy sends no alert.                                                                                              | The developer gets the alert `cycle.degraded`.     | Medium |

## What changes

- A cycle run reads the whole feed, not only the changes since the last run (FF1).
- The feed read stops only at the last page or at a repeated page (FF2).
- The totals of a run count each vacancy of the feed one time (FF3).
- An empty feed after a good cycle sends `cycle.degraded` with the rule that exists (FF4).

## Impact

| Area      | Items                                                                                                                                                                                 |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | `GET /admin/scrape-status`: other numbers in `found` and `newCount` for Happy Monday                                                                                                  |
| Files     | `apps/back/src/scrape/engine/scrape-engine.ts`, `stop-rules.ts` in the same folder, `apps/back/src/scrape/scrape-site.job.ts`, `apps/back/src/scrape/site-query-runner.ts` (comments) |
| Tests     | `scrape-engine.spec.ts` with NEW fixtures `feed-unchanged.json` and `feed-old.json`, `apps/back/test/scrape-run.db-spec.ts`                                                           |
| Docs      | `docs/scraper-architecture.md` §4, §5.3, §5.4 and §9                                                                                                                                  |
| Database  | No change. The old rows of `scrape_run` keep their totals                                                                                                                             |
| Front app | No change                                                                                                                                                                             |

## Validation

- [x] 1. Requirements and scenarios — 4 MODIFIED requirements in 3 deltas (`scrape-engine`, `scrape-run`, `scrape-alerts`). Each scenario has WHEN and THEN.
- [x] 2. Names exist — `prepare()`, `feedRequest()`, `lastDoneStartedAt()`, `previousCycleFound()` and the test files exist. `feedStopReason()` and the 2 fixtures are marked NEW.
- [x] 3. No conflict — change `261229-1509` adds other requirements to `scrape-alerts`. No other open change has a delta for `scrape-engine` or `scrape-run`.
- [x] 4. Decisions — FF1 and FF2: "Feed mode". FF3: "Run progress and checkpoint" and "Run heartbeat". FF4: "Alerts at the end of a run". FF5: no task, because the adapter does not change.
- [x] 5. Tests — unit tests and database tests check all scenarios. The facts of the feed come from the real feed (`design.md` §2).
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. No new term.
- [x] 8. Description — a bug report table with no history of the work.
- [x] 9. Change ID — `261229-1507` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — no new endpoint. `GET /admin/scrape-status` keeps its access check and its fields.
- [x] 12. Helpers — no helper fits, and the change adds no helper.
