# 261226-1415 — Daily email digest

Status: Implemented
Type: Feature
Depends on: 261226-1413 (`EmailSender`), 261226-1414 (`notification_setting`)
Decisions: ED1–ED11 (`design.md` §1)

## Description

A customer with the email digest on gets one email a day at most, at about 19:00 Kyiv time. The email has the vacancies that Houndex found after the last digest and that the customer did not open. With no new vacancies, Houndex sends no email.
Today a customer must open the site to see the new vacancies.

## What changes

- NEW job `EmailDigestJob` in the worker, each day at 19:00 Kyiv time (ED1).
- NEW table `email_digest`: one row for each customer and day (ED2).
- NEW query of the vacancies that Houndex found in a period (ED3, ED4).
- NEW template of the email with HTML and plain text (ED8, ED9).
- NEW alert `email.stopped` for a problem that needs a person (ED6).
- NEW scripts `email:digest` and `email:preview` for the developer (ED11).

The email gets its unsubscribe link with change `261226-1416`. Do not set `RESEND_API_KEY` in production before the changes `261226-1416` and `261226-1417` are deployed.

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Files     | Back app: `apps/back/prisma/schema.prisma`, NEW `apps/back/src/email-digest/`, `apps/back/src/vacancy-feed/` (`feed-sql.ts`, `vacancy-feed.service.ts`, `vacancy-feed.module.ts`), `apps/back/src/alerts/alert-port.ts`, `apps/back/src/worker.module.ts`, `apps/back/src/vacancy/dedup-key.ts`, `apps/back/package.json`. Shared: NEW `packages/shared/src/vacancy-text.ts`, `packages/shared/src/utils/string.ts`, `packages/shared/src/utils/date.ts`. Front app: `apps/front/src/features/vacancies/vacancy.ts` and its imports |
| Tests     | NEW `apps/back/test/email-digest.db-spec.ts`, NEW `apps/back/src/email-digest/digest-template.spec.ts`, NEW `apps/back/src/worker.module.spec.ts`, NEW `packages/shared/src/vacancy-text.spec.ts`, `string.spec.ts` and `date.spec.ts` in `packages/shared/src/utils/`                                                                                                                                                                                                                                                              |
| Docs      | `docs/mailer-architecture.md`, `docs/user-data-architecture.md`, `docs/scraper-architecture.md` §5.3 and §9, `docs/general-utility.md`, `README.md`, `openspec/project.md` §3 and §8, `openspec/README.md` §10                                                                                                                                                                                                                                                                                                                      |
| Database  | NEW table `email_digest`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Front app | No visible change: 3 text functions move to `@repo/shared`                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

## Validation

- [x] 1. Requirements and scenarios — 3 capabilities: `email-digest` (NEW, 6 requirements, 28 scenarios), `shared-helpers` (2 requirements) and `vacancy-pages` (1 requirement). Each scenario has WHEN and THEN.
- [x] 2. Names exist — `feedSql()`, `foundByJoinSql()`, `workerHandlers()`, `ALERT_PORT`, `safeHttpUrl()` and the 3 text functions exist. The new files and functions are marked NEW.
- [x] 3. No conflict — the changes `261226-1416` and `261226-1417` only add requirements to these capabilities.
- [x] 4. Decisions — ED1, ED10: "Digest job of the worker". ED2, ED5: "One digest a day". ED3, ED4: "Vacancies of a digest". ED6: "Errors of the digest". ED7: "Order of the customers". ED8, ED9: "Content of the digest email". ED11: tasks.
- [x] 5. Tests — unit tests and database tests check all scenarios. The query, its time, the type `json` and the size of the email were tried before.
- [x] 6. Migration — one migration with `migration.sql` and `down.sql`.
- [x] 7. Writing rules — no banned word, active voice, present tense. 2 new terms are in the glossary task.
- [x] 8. Description — a feature explanation, then the limit of today.
- [x] 9. Change ID — `261226-1415` is the only folder with this ID.
- [x] 10. Diagrams — No diagram in the change. The diagrams of `docs/mailer-architecture.md` were rendered.
- [x] 11. Security scenarios — no endpoint and no page. "Vacancies of another customer stay private", "HTML in a title is text" and "Log has no private data" check the job.
- [x] 12. Helpers — `safeHttpUrl()` is in use. `escapeHtml()` and `kyivDay()` have a task for their rows.
