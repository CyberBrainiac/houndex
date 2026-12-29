# 261229-1509 — Alerts by email

Status: Implemented
Type: Feature
Depends on: 261229-1507 (no wrong `cycle.degraded` for a feed site)
Decisions: AE1–AE8 (`design.md` §1)

## Description

The developer gets an email at most 5 minutes after the worker saves an alert, for example when a site blocks the scraper.
Today the alerts are only in the database and in the log of the worker. Nobody knows about a problem until a person looks there.

## What changes

- NEW job `alert-email` in the worker: every 5 minutes, it sends the new alerts in one email (AE1–AE4).
- The email tells for each alert what happened, where, when and what to do (AE5).
- With no key of the email service, the job does not run, and the log tells it (AE6).
- `docs/mailer-architecture.md` gets a new order of the steps before production, because the alerts need the key now (AE7).

## Impact

| Area      | Items                                                                                                                                                                    |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Endpoints | No change                                                                                                                                                                |
| Files     | NEW `apps/back/src/alerts/alert-email.job.ts`, NEW `apps/back/src/alerts/alert-template.ts`, `apps/back/src/worker.module.ts`                                            |
| Tests     | NEW `apps/back/src/alerts/alert-template.spec.ts`, NEW `apps/back/test/alert-email.db-spec.ts`, `apps/back/src/worker.module.spec.ts`                                    |
| Docs      | `docs/scraper-architecture.md` §1, §5.3, §9, §13; `docs/mailer-architecture.md` §4, §7, §10; `docs/deployment.md` §5; `openspec/project.md` §3; `openspec/README.md` §10 |
| Database  | No migration. The job fills the column `alert_event.sent_at`, and the index `alert_event_unsent_idx` exists                                                              |
| Server    | The developer adds `RESEND_API_KEY` to `/srv/houndex/secrets/app.env`                                                                                                    |
| Front app | No change                                                                                                                                                                |

## Validation

- [x] 1. Requirements and scenarios — 3 ADDED requirements with 11 scenarios in 1 delta (`scrape-alerts`). Each scenario has WHEN and THEN.
- [x] 2. Names exist — `EmailSender`, `EMAIL_SENDER`, `EmailError`, `canSendDigest()`, `workerHandlers()`, the table `alert_event` and its index exist. The job, the template and the tests are marked NEW.
- [x] 3. No conflict — change `261229-1507` modifies "Alerts at the end of a run", and this change only adds requirements. "Digest job of the worker" stays correct: the log has one line.
- [x] 4. Decisions — AE1–AE4, AE7, AE8: "Email of the new alerts". AE5: "Content of the alert email". AE6: "Alert email job of the worker".
- [x] 5. Tests — unit tests and a database test check all scenarios.
- [x] 6. Migration — none. The column `sent_at` exists.
- [x] 7. Writing rules — no banned word, active voice, present tense. The new term "Alert email" is in the glossary task.
- [x] 8. Description — a feature explanation with the business need.
- [x] 9. Change ID — `261229-1509` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — no new endpoint, Server Action or page. The delta has a scenario for a text of another site (SEC-08.6).
- [x] 12. Helpers — the change uses `escapeHtml()`, `siteName()` and `formatKyivDateTime()`. No new helper.
