# 261230-1534 — Sign-in with the email and the password

Status: Draft
Type: Feature
Depends on: 261230-1531 (`SessionService`), 261230-1532 (lowercase email)
Decisions: PS1–PS10 (`design.md` §1)

## Description

A customer signs in with the email and the password. The answer never tells if an email has an account, and each wrong password makes the guessing slower.
The back app saves only a hash of the password, so a copy of the database does not show it.

## What changes

- NEW table `password_credential` (PS1).
- NEW `PasswordHasher` with Argon2id (PS2, PS3).
- NEW endpoint `POST /auth/sign-in` (PS4–PS6).
- NEW limit of requests for each email (PS7).
- A longer wait after 10 wrong tries (PS8).
- A password never opens an admin account (PS9).
- The person chooses if the browser remembers the session (PS10).

## Impact

| Area      | Items                                                                                                                                                                                                                                            |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Endpoints | NEW `POST /auth/sign-in` (public)                                                                                                                                                                                                                |
| Files     | `apps/back/prisma/schema.prisma`, NEW `apps/back/src/password/`, NEW `apps/back/src/common/rate-limit/key-rate.guard.ts`, NEW `apps/back/src/common/dto/email.decorator.ts`, `apps/back/src/app.module.ts`, `packages/shared/src/error-codes.ts` |
| Tests     | NEW `apps/back/src/password/password-hasher.spec.ts`, NEW `apps/back/test/password-sign-in.db-spec.ts`                                                                                                                                           |
| Docs      | `docs/auth-architecture.md`, `docs/user-data-architecture.md`, `openspec/project.md` §3, §4, `openspec/README.md` §10                                                                                                                            |
| Database  | NEW table `password_credential`                                                                                                                                                                                                                  |
| Front app | No change. Change `261230-1540` adds the form.                                                                                                                                                                                                   |

No customer can set a password before change `261230-1537`. The tests write the rows.

## Validation

- [x] 1. Requirements and scenarios — `password-sign-in` (4 requirements, 19 scenarios). Each scenario has WHEN and THEN.
- [x] 2. Names exist — `ThrottlerGuard`, `ERROR_TABLE` and `app_user` exist. `crypto.argon2()` is in Node.js 26. The other names are marked NEW.
- [x] 3. No conflict — change `261230-1537` uses the table and does not modify these requirements.
- [x] 4. Decisions — PS1: the migration task. PS2 to PS4: "Hash of a password". PS5, PS6, PS9: "Same answer for each refused sign-in". PS7, PS10: "Sign-in with a password". PS8: "Wait after wrong passwords".
- [x] 5. Tests — unit tests and database tests check all scenarios. No `(journey)` mark.
- [x] 6. Migration — one migration for `password_credential`. The old code does not read the new table.
- [x] 7. Writing rules — no banned word, active voice, present tense; new terms are in the glossary task.
- [x] 8. Description — a feature explanation with the business need. No history of the work.
- [x] 9. Change ID — `261230-1534` is the only folder with this ID.
- [x] 10. Diagrams — 1 flowchart, rendered with Mermaid.
- [x] 11. Security scenarios — wrong body, cross-site request, rate limits and SEC-04.3 have scenarios. The endpoint is public: it starts the session.
- [x] 12. Helpers — no helper of the list fits. `IsAccountEmail()` is a decorator next to `IsPlainText()`.
