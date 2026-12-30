# 261230-1535 — Emails of the sign-in

Status: Draft
Type: Feature
Depends on: none
Decisions: SE1–SE8 (`design.md` §1)

## Description

The worker sends the short emails of the sign-in: the two emails with a code and the three notices. A notice tells the owner about a change in the account, so the owner sees a change that another person made.
In development with no Resend key, each email goes to a file, so the developer can read the code.

## What changes

- NEW texts of the 5 emails (SE1, SE2).
- NEW job `AuthEmailJob` for the notices (SE3–SE5).
- NEW sender address `sign-in@account.houndex.online` (SE6).
- In development with no key, NEW `FileEmailSender` writes each email to a file (SE7).
- The preview command also writes the new emails (SE8).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                                                                   |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                                                                                                                                                                                                                                               |
| Files     | NEW `apps/back/src/auth-email/`, `apps/back/src/common/email/email.module.ts`, NEW `apps/back/src/common/email/file-email-sender.ts`, NEW `apps/back/src/common/email/email-layout.ts`, `apps/back/src/email-digest/digest-template.ts`, `apps/back/src/email-digest/preview-digest.ts`, `apps/back/src/worker.module.ts`, `.gitignore` |
| Tests     | NEW `apps/back/src/auth-email/auth-email-templates.spec.ts`, NEW `apps/back/test/auth-email.db-spec.ts`, NEW `apps/back/src/common/email/file-email-sender.spec.ts`, `apps/back/src/common/email/email.module.spec.ts`                                                                                                                  |
| Docs      | `docs/mailer-architecture.md`, `docs/development.md`, `docs/domain-and-email-setup.md`, `openspec/project.md` §3, §8, `openspec/README.md` §10                                                                                                                                                                                          |
| Database  | No change                                                                                                                                                                                                                                                                                                                               |
| Front app | No change                                                                                                                                                                                                                                                                                                                               |

Before the first real email, the developer adds the domain `account.houndex.online` in Resend and Cloudflare. The API key must permit all domains.

## Validation

- [x] 1. Requirements and scenarios — `auth-email` (3 requirements, 9 scenarios); `email-sender` (2 requirements, 5 scenarios). Each scenario has WHEN and THEN.
- [x] 2. Names exist — `EmailSender`, `EmailError`, `LogEmailSender`, `canSendEmail()`, `workerHandlers()` and `digestEmail()` exist. The other names are marked NEW.
- [x] 3. No conflict — change `261230-1536` adds the kind `code` in the capability `email-code`.
- [x] 4. Decisions — SE1, SE2: "Content of the sign-in emails". SE3, SE6: "Notice emails". SE4, SE5: "Job of the sign-in emails". SE7: "Email in a file" and "Choice of the email sender". SE8: the task of the preview.
- [x] 5. Tests — unit tests and database tests check all scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense; new terms are in the glossary task.
- [x] 8. Description — a feature explanation with the business need. No history of the work.
- [x] 9. Change ID — `261230-1535` is the only folder with this ID.
- [x] 10. Diagrams — no diagram in the change.
- [x] 11. Security scenarios — no new endpoint. SEC-10.6 has scenarios for the log.
- [x] 12. Helpers — uses `escapeHtml()` and `kyivDay()`. No new helper.
