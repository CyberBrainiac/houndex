# 261230-1537 — New account, password restore and password reset

Status: Draft
Type: Feature
Depends on: 261230-1534 (`PasswordHasher`), 261230-1535 (notice emails), 261230-1536 (checked code)
Decisions: SP1–SP9 (`design.md` §1)

## Description

After a correct email code, a person sets a password. A new person gets an account, and a customer who forgot the password gets the access back. A signed-in customer changes the password with the current one.
Each new password signs all other devices out, so a thief with an old session loses the access.

## What changes

- NEW endpoint `POST /auth/set-password` (SP1–SP5).
- NEW endpoint `PUT /me/password` (SP6, SP7).
- NEW rules of a password: 15 characters, and no known stolen password (SP8, SP9).
- `GET /me` tells if the customer has a password (SP6).

## Impact

| Area      | Items                                                                                                                                                                                                                           |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | NEW `POST /auth/set-password` (public, with the cookie of a checked code), NEW `PUT /me/password` (session), `GET /me` (NEW field `hasPassword`)                                                                                |
| Files     | `apps/back/src/password/`, `apps/back/src/user-account/`, `apps/back/src/common/outbound/allowed-hosts.ts`, `packages/shared/src/account.ts`, `packages/shared/src/error-codes.ts`, NEW `packages/shared/src/password-rules.ts` |
| Tests     | NEW `apps/back/test/set-password.db-spec.ts`, NEW `apps/back/src/password/stolen-password.service.spec.ts`, `apps/back/test/user-account.db-spec.ts`, NEW `packages/shared/src/password-rules.spec.ts`                          |
| Docs      | `docs/security.md` (SEC-04.8), `docs/auth-architecture.md`, `openspec/project.md` §3, `openspec/README.md` §10                                                                                                                  |
| Database  | No change                                                                                                                                                                                                                       |
| Front app | The mock back app gets `hasPassword`. Changes `261230-1540` and `261230-1541` use the endpoints.                                                                                                                                |

## Validation

- [x] 1. Requirements and scenarios — `set-password` (4 requirements, 29 scenarios); `user-account` (1 requirement, 4 scenarios). Each scenario has WHEN and THEN.
- [x] 2. Names exist — `GET /me` and `Account` exist. The earlier changes make `PasswordHasher`, `KeyRateGuard` and the checked flow. The other names are marked NEW.
- [x] 3. No conflict — no other open change modifies "Read the account".
- [x] 4. Decisions — SP1, SP3, SP5: "New account after a checked code". SP2, SP8, SP9: "Rules of a password". SP4: "Password restore". SP6, SP7: "Password reset" and "Read the account".
- [x] 5. Tests — unit tests and database tests check all scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense; new terms are in the glossary task.
- [x] 8. Description — a feature explanation with the business need. No history of the work.
- [x] 9. Change ID — `261230-1537` is the only folder with this ID.
- [x] 10. Diagrams — 1 flowchart, rendered with Mermaid.
- [x] 11. Security scenarios — no session, user ID of another customer, wrong input, cross-site request and rate limits have scenarios.
- [x] 12. Helpers — no listed helper fits. `hasPasswordLength()` is feature code of the sign-in.
