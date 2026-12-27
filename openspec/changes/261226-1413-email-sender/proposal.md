# 261226-1413 — Email sender

Status: Implemented
Type: Feature
Depends on: none
Decisions: ES1–ES7 (`design.md` §1)

## Description

The back app can send an email through the email service Resend. In development with no API key, it writes a log line and sends nothing. The daily digest and later emails, for example for the sign-in, use this part.
Today the domain is ready to send emails, but the back app has no code for them.

## What changes

- NEW interface `EmailSender` with two classes: `ResendEmailSender` and `LogEmailSender` (ES1, ES5).
- NEW error `EmailError` with a kind that tells the job what to do (ES4).
- NEW allowed host `api.resend.com` (ES3).
- NEW env variable `RESEND_API_KEY` (ES5).

No job and no endpoint uses the sender yet.

## Impact

| Area      | Items                                                                                                                                                                                                                                                                       |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                                                                                                                                                                                   |
| Files     | NEW `apps/back/src/common/email/` (`email-sender.ts`, `email-error.ts`, `resend-email-sender.ts`, `log-email-sender.ts`, `email.module.ts`), `apps/back/src/common/outbound/allowed-hosts.ts`, `apps/back/src/common/config/env.ts`, `apps/back/.env.example`, `turbo.json` |
| Tests     | NEW `resend-email-sender.spec.ts`, `log-email-sender.spec.ts` and `email.module.spec.ts` in `apps/back/src/common/email/`, `apps/back/src/common/config/env.spec.ts`                                                                                                        |
| Docs      | `docs/mailer-architecture.md`, `openspec/project.md` §3 and §8, `openspec/README.md` §10                                                                                                                                                                                    |
| Database  | No change                                                                                                                                                                                                                                                                   |
| Front app | No change                                                                                                                                                                                                                                                                   |

## Validation

- [x] 1. Requirements and scenarios — 2 capabilities: `email-sender` (NEW, 4 requirements, 12 scenarios) and `back-config` (1 requirement, 2 scenarios). Each scenario has WHEN and THEN.
- [x] 2. Names exist — `safeFetch()`, `createSafeFetch()`, `ALLOWED_HOSTS` and `parseEnv()` exist. The new files are marked NEW. The API of Resend was read in its documentation on 2026-12-26.
- [x] 3. No conflict — no other open change has these requirements.
- [x] 4. Decisions — ES1, ES2, ES3, ES7: "Email through Resend". ES4: "Kinds of email errors". ES5: "Choice of the email sender", "Resend key variable". ES6: "Email in the log", "Error has no private data".
- [x] 5. Tests — unit tests with a fake transport check all scenarios. The request, the lost answer and the error `409` were tried with a local server that follows the documentation of Resend.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. 2 new terms are in the glossary task.
- [x] 8. Description — a feature explanation, then the limit of today.
- [x] 9. Change ID — `261226-1413` is the only folder with this ID.
- [x] 10. Diagrams — No diagram.
- [x] 11. Security scenarios — no endpoint, no Server Action and no page. The scenarios for SEC-07.3 and SEC-10.6 exist.
- [x] 12. Helpers — no listed helper fits. No new helper.
