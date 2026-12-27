# 261226-1416 — Unsubscribe from the email digest

Status: Implemented
Type: Feature
Depends on: 261226-1415 (`email_digest`, the template)
Decisions: UN1–UN6 (`design.md` §1)

## Description

A customer can turn the email digest off from the email, with no sign-in. The email has a link to a page with one button. Mail services such as Gmail also show their own button "Unsubscribe", and it works with one click.
A customer who cannot stop an email reports it as spam. Such reports stop the emails for all customers.

## What changes

- NEW endpoint `POST /email-digests/unsubscribe` with the token of the email (UN1, UN2).
- NEW public page `/unsubscribe` with the button `Turn off the email digest` (UN3).
- NEW Route Handler `/api/unsubscribe` of the front app for the button of the mail services (UN4, UN5).
- Each digest has the link `Unsubscribe` and the 2 headers for the mail services (UN6).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                                                                                                                                             |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | NEW `POST /email-digests/unsubscribe` (back app), NEW `POST /api/unsubscribe` and `GET /api/unsubscribe` (front app)                                                                                                                                                                                                                                                                                              |
| Files     | Back app: NEW `apps/back/src/email-digest/unsubscribe/`, `digest-template.ts` and `email-digest.job.ts` in `apps/back/src/email-digest/`, `apps/back/src/app.module.ts`. Front app: NEW `apps/front/src/app/(public)/unsubscribe/page.tsx`, NEW `apps/front/src/app/api/unsubscribe/route.ts`, NEW `apps/front/src/features/unsubscribe/`, `apps/front/src/lib/routes.ts`, `apps/front/src/test/mock-back-app.ts` |
| Tests     | NEW `apps/back/test/email-unsubscribe.db-spec.ts`, `apps/back/src/email-digest/digest-template.spec.ts`, `apps/back/test/email-digest.db-spec.ts`, NEW `unsubscribe-form.spec.tsx`, NEW `apps/front/src/app/api/unsubscribe/route.spec.ts`, `apps/front/src/app/pages.spec.tsx`                                                                                                                                   |
| Docs      | `docs/security.md` (SEC-01.14), `docs/mailer-architecture.md`, `docs/user-data-architecture.md`                                                                                                                                                                                                                                                                                                                   |
| Database  | No change                                                                                                                                                                                                                                                                                                                                                                                                         |
| Front app | NEW page `/unsubscribe`                                                                                                                                                                                                                                                                                                                                                                                           |

## Validation

- [x] 1. Requirements and scenarios — 3 capabilities: `email-unsubscribe` (NEW, 3 requirements, 15 scenarios), `email-digest` (1 requirement, 2 scenarios) and `front-pages` (a new row of the page list). Each scenario has WHEN and THEN.
- [x] 2. Names exist — the changed files exist or change `261226-1415` makes them. The new routes, files and the page are marked NEW.
- [x] 3. No conflict — no other change has these requirements.
- [x] 4. Decisions — UN1, UN2: "Turn the digest off with a token". UN3: "Unsubscribe page". UN4, UN5: "One-click unsubscribe". UN6: "Unsubscribe link in the email".
- [x] 5. Tests — database tests, front tests and tests of the Route Handler check all scenarios. A `POST` with a form body was tried with `next dev`.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. 1 new term is in the glossary task.
- [x] 8. Description — a feature explanation with the business need.
- [x] 9. Change ID — `261226-1416` is the only folder with this ID.
- [x] 10. Diagrams — No diagram in the change. The diagram of `docs/mailer-architecture.md` §5 was rendered.
- [x] 11. Security scenarios — the public endpoint has the scenarios for an unknown token, wrong input, a form body and a request from another site. The token takes the place of the session (UN1).
- [x] 12. Helpers — no listed helper fits. No new helper.
