# 261230-1538 — One account for Google and the password

Status: Draft
Type: Feature
Depends on: 261230-1532 (`POST /auth/google`), 261230-1535 (notice emails), 261230-1537 (accounts with a password)
Decisions: AJ1–AJ6 (`design.md` §1)

## Description

A customer with a password clicks `Continue with Google` and opens the same account. Without this change, the click makes a second and empty account.
The two sign-ins join only when Google owns the mailbox. For another address, Google checked the email one time in the past, and the mailbox can have a new owner today.

## What changes

- A first Google sign-in with the email of a password account joins this account, when Google owns the mailbox (AJ1, AJ2).
- For another mailbox, the answer asks for the password (AJ3).
- An admin account never joins (AJ4).
- A Google sign-in does not change the email of an account with a password (AJ5).
- The owner gets a notice email (AJ2).

## Impact

| Area      | Items                                                                                                                                              |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | `POST /auth/google` (NEW answer `409`)                                                                                                             |
| Files     | `apps/back/src/user-account/user-account.service.ts`, `apps/back/src/google-sign-in/google-token.service.ts`, `packages/shared/src/error-codes.ts` |
| Tests     | `apps/back/test/user-account.db-spec.ts`, `apps/back/test/google-sign-in.db-spec.ts`                                                               |
| Docs      | `docs/auth-architecture.md`, `docs/user-data-architecture.md`, `docs/development.md`                                                               |
| Database  | No change                                                                                                                                          |
| Front app | No change. The Google button shows the message of a `409`.                                                                                         |

## Validation

- [x] 1. Requirements and scenarios — `user-account` (2 requirements, 11 scenarios); `google-sign-in` (1 requirement, 4 scenarios). Each scenario has WHEN and THEN.
- [x] 2. Names exist — `signIn()` and `user_identity` exist. The earlier changes make the lock, the notice and `GoogleTokenService`. The other names are marked NEW.
- [x] 3. No conflict — it modifies "Customer of a provider profile" after change `261230-1532`, with the text of that change.
- [x] 4. Decisions — AJ1, AJ3: "Mailbox of Google". AJ2, AJ4, AJ6: "Join of a provider profile and a password account". AJ5: "Customer of a provider profile".
- [x] 5. Tests — unit tests and database tests check all scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense; no new term.
- [x] 8. Description — a feature explanation with the business need. No history of the work.
- [x] 9. Change ID — `261230-1538` is the only folder with this ID.
- [x] 10. Diagrams — 1 flowchart, rendered with Mermaid.
- [x] 11. Security scenarios — no new endpoint. SEC-04.14 has scenarios for the wrong mailbox and the admin.
- [x] 12. Helpers — no new helper.
