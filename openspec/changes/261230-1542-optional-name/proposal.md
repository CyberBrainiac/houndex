# 261230-1542 — Optional name of a customer

Status: Draft
Type: Feature
Depends on: none
Decisions: ON1–ON5 (`design.md` §1)

## Description

A customer can write a name on the account page, and can also leave it empty. The sign-up does not ask for it.
With an empty name, the app shows the part of the email before `@`. A new account needs only an email.

## What changes

- An empty name is correct (ON1).
- NEW helper `displayName()` gives the text that the app shows (ON2).
- NEW endpoint `PUT /me/name` (ON3).
- The header shows the name, or the part of the email (ON4).
- The account page has a field for the name (ON5).

## Impact

| Area      | Items                                                                                                                                                                                                                                                      |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | NEW `PUT /me/name` (session)                                                                                                                                                                                                                               |
| Files     | `apps/back/src/user-account/`, `packages/shared/src/utils/string.ts`, `apps/front/src/components/site-header.tsx`, `apps/front/src/features/account/`, `apps/front/src/test/mock-back-app.ts`                                                              |
| Tests     | `apps/back/test/user-account.db-spec.ts`, `packages/shared/src/utils/string.spec.ts`, `apps/front/src/app/(public)/layout.spec.tsx`, NEW `apps/front/src/features/account/name-form.spec.tsx`, `apps/front/src/features/account/account-settings.spec.tsx` |
| Docs      | `docs/general-utility.md`, `docs/user-data-architecture.md`                                                                                                                                                                                                |
| Database  | No change. An empty name is an empty text, and the column stays not null.                                                                                                                                                                                  |
| Front app | The header, `/settings`                                                                                                                                                                                                                                    |

## Validation

- [x] 1. Requirements and scenarios — `shared-helpers` (1 requirement, 2 scenarios); `user-account` (1 requirement, 6 scenarios); `front-pages` (1 requirement, 3 scenarios); `settings-pages` (2 requirements, 6 scenarios). Each scenario has WHEN and THEN.
- [x] 2. Names exist — `UserAccountController`, `IsPlainText()`, `SiteHeader` and `AccountSettings` exist. The other names are marked NEW.
- [x] 3. No conflict — no other open change modifies "Account menu" or "Account page".
- [x] 4. Decisions — ON1, ON3: "Change the name". ON2: "Name to show". ON4: "Account menu". ON5: "Name of the customer" and "Account page".
- [x] 5. Tests — unit tests and database tests check all scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense; no new term.
- [x] 8. Description — a feature explanation with the business need. No history of the work.
- [x] 9. Change ID — `261230-1542` is the only folder with this ID.
- [x] 10. Diagrams — no diagram in the change.
- [x] 11. Security scenarios — no session, user ID of another customer, wrong input and cross-site request have scenarios.
- [x] 12. Helpers — uses `IsPlainText()`. NEW `displayName()` has a row task.
