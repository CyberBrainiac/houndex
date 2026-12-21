# 261217-1355 — Scrape alerts

Status: Implemented
Type: Feature
Depends on: 261217-1319 (`JobHandler`, `deadLetter` option), 261217-1325 (`ScrapeSiteJob`, run end states), 261217-1330 (`ScrapeError` kinds)
Decisions: AL1–AL8 (`design.md` §1)

## Description

The scraper tells the developer when a site needs a person: the site blocks the scraper, the layout of a site changed, a result page is not found, a site that had vacancies gives none, or a site job fails after all its retries. Each event is saved in an outbox table and written to the log one time for each site in a cycle. The admin Telegram channel will send the saved events later.
Today these problems show only as failed runs in the run log.

## What changes

- NEW port `ALERT_PORT` and NEW `OutboxAlertService` with the table `alert_event` (AL1–AL4).
- `ScrapeSiteJob` sends an event at the end of a run that needs a person (AL5).
- NEW dead-letter queue `scrape-dead` and `ScrapeDeadJob` for the jobs that used all retries (AL6).
- The events have no private data (AL8).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Files     | `apps/back/prisma/schema.prisma`, NEW migration `apps/back/prisma/migrations/<timestamp>_alert_event/` (`migration.sql`, `down.sql`), NEW `apps/back/src/alerts/` (`alert-port.ts`, `outbox-alert.service.ts`, `alerts.module.ts`), NEW `apps/back/src/scrape/scrape-dead.job.ts`, `apps/back/src/scrape/scrape-site.job.ts`, `apps/back/src/scrape/scrape-queues.ts`, `apps/back/src/scrape/run-log.service.ts`, `apps/back/src/worker.module.ts` |
| Tests     | NEW `apps/back/test/alert-outbox.db-spec.ts`, NEW `apps/back/src/scrape/scrape-dead.job.spec.ts`, `apps/back/src/scrape/scrape-queues.spec.ts`, `apps/back/src/scrape/scrape-site.job.spec.ts`, `apps/back/test/scrape-run.db-spec.ts`                                                                                                                                                                                                             |
| Docs      | `openspec/README.md` §10, `docs/scraper-architecture.md` §9                                                                                                                                                                                                                                                                                                                                                                                        |
| Database  | NEW table `alert_event`                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Front app | No change                                                                                                                                                                                                                                                                                                                                                                                                                                          |

## Validation

- [x] 1. Requirements and scenarios — capability `scrape-alerts` (NEW): 4 ADDED requirements, 17 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `JobHandler` (change `261217-1319`), `ScrapeSiteJob`, the job data with `site` (change `261217-1325`), `ScrapeError` (change `261217-1330`) exist in those changes. The port, the service, the table and `ScrapeDeadJob` are marked NEW.
- [x] 3. No conflict — this change adds the option `deadLetter` to the site queues; "Site queues" of change `261217-1325` lists the other options and stays true. The cut of `error_message` (SR9) also removes the query strings of URLs: SR9 stays true. No requirement is modified.
- [x] 4. Decisions — AL1–AL4 (with `jobKey`): "Alert outbox". AL5 (with the sums of the cycle and the failed send): "Alerts at the end of a run". AL6: "Dead site job alert". AL8: "No private data in alerts". AL7: the doc update.
- [x] 5. Tests — database tests for the outbox and the dead-letter queue; the site job tests with a fake port. No `(journey)` mark.
- [x] 6. Migration — one migration with `migration.sql` and `down.sql` (rule of change `261217-1318`, DB8).
- [x] 7. Writing rules — no banned word, active voice, present tense. The terms "Alert event", "Alert outbox" are in the glossary task.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261217-1355` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — not necessary: no endpoint, Server Action or page. "Message of a layout error is cut" checks that no query string or line break gets to an event (SEC-10.6, SEC-03.10).
- [x] 12. Helpers — no new helper. The cut of the message uses the same function as `error_message` of change `261217-1325`.
