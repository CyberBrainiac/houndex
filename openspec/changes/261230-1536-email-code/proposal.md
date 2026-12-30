# 261230-1536 — Code by email

Status: Draft
Type: Feature
Depends on: 261230-1531 (`AuthCleanupJob`, `readCookie()`), 261230-1532 (lowercase email), 261230-1534 (`password_credential`), 261230-1535 (`AuthEmailJob`)
Decisions: EC1–EC12 (`design.md` §1)

## Description

A person proves that a mailbox is theirs with a code of 8 digits. The code opens a new account or a new password, and it works only in the browser that asked for it.
The answers are the same for each email, so nobody can learn who has an account.

## What changes

- NEW endpoint `POST /auth/email-code`: starts an email flow (EC1–EC3).
- The worker makes the code, chooses the email and sends it (EC4–EC8).
- NEW endpoint `POST /auth/check-code`: checks the code and counts the tries (EC9, EC10).
- NEW table `email_code` and NEW env variable `AUTH_CODE_SECRET` (EC2, EC11).
- The security rule SEC-04.12 permits a code (EC12).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                                                                                  |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Endpoints | NEW `POST /auth/email-code`, NEW `POST /auth/check-code` (public)                                                                                                                                                                                                                                                                                      |
| Files     | `apps/back/prisma/schema.prisma`, NEW `apps/back/src/email-code/`, `apps/back/src/auth-email/auth-email.job.ts`, `apps/back/src/auth-cleanup/auth-cleanup.job.ts`, `apps/back/src/common/config/env.ts`, `apps/back/src/worker.module.ts`, `apps/back/src/app.module.ts`, `apps/back/.env.example`, `turbo.json`, `packages/shared/src/error-codes.ts` |
| Tests     | NEW `apps/back/test/email-code.db-spec.ts`, `apps/back/test/auth-email.db-spec.ts`, `apps/back/test/auth-cleanup.db-spec.ts`, `apps/back/src/common/config/env.spec.ts`                                                                                                                                                                                |
| Docs      | `docs/security.md` (SEC-04.12, "Out of scope"), `docs/auth-architecture.md`, `docs/mailer-architecture.md`, `docs/development.md`, `docs/deployment.md`, `openspec/project.md` §3, §8, `openspec/README.md` §10                                                                                                                                        |
| Database  | NEW table `email_code`, NEW index on `app_user.email`                                                                                                                                                                                                                                                                                                  |
| Front app | No change. Change `261230-1540` adds the pages.                                                                                                                                                                                                                                                                                                        |

## Validation

- [x] 1. Requirements and scenarios — `email-code` (4 requirements, 30 scenarios); `user-session` (1 requirement, 1 scenario); `back-config` (1 requirement, 2 scenarios). Each scenario has WHEN and THEN.
- [x] 2. Names exist — changes `261230-1531` to `261230-1535` make `readCookie()`, `AuthCleanupJob`, `password_credential` and `AuthEmailJob`. The other names are marked NEW.
- [x] 3. No conflict — no other change has these requirements.
- [x] 4. Decisions — EC1 to EC3, EC11: "Start of an email flow". EC4 to EC6, EC8: "Email of an email flow". EC7: "Limit of the codes for an address". EC9, EC10: "Check of a code". EC12: the task of `docs/security.md`.
- [x] 5. Tests — unit tests and database tests check all scenarios. No `(journey)` mark.
- [x] 6. Migration — one migration for `email_code` and an index. The old code works with both.
- [x] 7. Writing rules — no banned word, active voice, present tense; new terms are in the glossary task.
- [x] 8. Description — a feature explanation with the business need. No history of the work.
- [x] 9. Change ID — `261230-1536` is the only folder with this ID.
- [x] 10. Diagrams — 1 flowchart, rendered with Mermaid.
- [x] 11. Security scenarios — no cookie, wrong input, cookie of another browser, cross-site request and rate limits have scenarios. The endpoints are public: the cookie of the flow takes the place of the session.
- [x] 12. Helpers — uses `readCookie()`. No new helper.
