# 261230-1541 — Sign-out and password on the account page

Status: Draft
Type: Feature
Depends on: 261230-1531 (`POST /auth/sign-out`), 261230-1537 (`PUT /me/password`, `hasPassword`), 261230-1540 (`NewPasswordForm`)
Implements (front only): 261230-1531, 261230-1537
Decisions: AS1–AS5 (`design.md` §1)

## Description

The sign-out ends the session on the server, so a copy of the cookie stops too. Today it deletes only the cookie of this browser.
On the account page, a customer changes the password and signs out on all devices.

## What changes

- `endSession()` also calls `POST /auth/sign-out` (AS1, AS2).
- `/settings` has the form `Change the password` for a customer with a password (AS3, AS4).
- `/settings` has the button `Sign out on all devices` (AS5).

## Impact

| Area      | Items                                                                                                                                                                                                                  |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No new endpoint                                                                                                                                                                                                        |
| Files     | `apps/front/src/lib/session/actions.ts`, `apps/front/src/lib/session/session.ts`, `apps/front/src/features/account/`, `apps/front/src/app/(app)/(protected)/settings/page.tsx`, `apps/front/src/test/mock-back-app.ts` |
| Tests     | `actions.spec.ts`, `session.spec.ts`, `account-settings.spec.tsx`, NEW `change-password-form.spec.tsx`                                                                                                                 |
| Docs      | `docs/auth-architecture.md`, `docs/user-data-architecture.md`                                                                                                                                                          |
| Database  | No change                                                                                                                                                                                                              |
| Front app | `/settings`, the button `Sign out`                                                                                                                                                                                     |

## Validation

- [x] 1. Requirements and scenarios — `front-access` (2 requirements, 10 scenarios); `settings-pages` (2 requirements, 7 scenarios). Each scenario has WHEN and THEN.
- [x] 2. Names exist — `endSession()`, `getSession()`, `AccountSettings` and the mock back app exist. The other names are marked NEW.
- [x] 3. No conflict — no other open change modifies "Sign-out" or "Session of the back app".
- [x] 4. Decisions — AS1, AS2: "Sign-out". AS3: "Session of the back app" and "Change of the password". AS4: "Change of the password". AS5: "Sign-out on all devices".
- [x] 5. Tests — unit tests of the front app check all scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense; no new term.
- [x] 8. Description — a feature explanation with the business need. No history of the work.
- [x] 9. Change ID — `261230-1541` is the only folder with this ID.
- [x] 10. Diagrams — no diagram in the change.
- [x] 11. Security scenarios — the Server Action exists and works with no session, for the cookie of the caller only. SEC-04.7 has a scenario. The page has its guard already.
- [x] 12. Helpers — no new helper.
