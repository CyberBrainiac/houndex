# 261230-1540 — Pages for the email and the password

Status: Draft
Type: Feature
Depends on: 261230-1534 (`POST /auth/sign-in`), 261230-1536 (email code), 261230-1537 (`POST /auth/set-password`), 261230-1539 (`GoogleButton`, `signInTarget()`)
Implements (front only): 261230-1534, 261230-1536, 261230-1537
Decisions: EP1–EP11 (`design.md` §1)

## Description

A person makes an account, signs in and restores the password with the email. The code from the email is easy to enter: the person pastes it, and the page checks it after the last digit.

## What changes

- `/sign-in` has the form with the email and the password (EP1).
- NEW pages `/sign-up` and `/forgot-password` with one field for the email (EP2, EP3).
- NEW page `/set-password`: first the code, then the new password (EP4–EP9).
- The choice `Remember me on this device` counts for the email too (EP11).
- The pages where an account can start have a line about the terms (EP10).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                                                               |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No new endpoint                                                                                                                                                                                                                                                                                                                     |
| Files     | `apps/front/src/app/(public)/sign-in/page.tsx`, NEW `apps/front/src/app/(public)/sign-up/page.tsx`, NEW `apps/front/src/app/(public)/forgot-password/page.tsx`, NEW `apps/front/src/app/(public)/set-password/page.tsx`, `apps/front/src/features/sign-in/`, `apps/front/src/lib/routes.ts`, `apps/front/src/test/mock-back-app.ts` |
| Tests     | NEW `password-sign-in-form.spec.tsx`, NEW `email-form.spec.tsx`, NEW `code-form.spec.tsx`, NEW `new-password-form.spec.tsx`, NEW `email-code-text.spec.ts`, `page.spec.tsx` of `/sign-in`, `apps/front/src/app/pages.spec.tsx`, NEW `apps/front/journey/sign-up.journey.ts`                                                         |
| Docs      | `docs/auth-architecture.md`, `docs/development.md`, `openspec/project.md` §3                                                                                                                                                                                                                                                        |
| Database  | No change                                                                                                                                                                                                                                                                                                                           |
| Front app | `/sign-in`, NEW `/sign-up`, NEW `/forgot-password`, NEW `/set-password`                                                                                                                                                                                                                                                             |

The pages `/terms` and `/privacy` need their legal text before the launch.

## Validation

- [x] 1. Requirements and scenarios — `email-sign-in-pages` (6 requirements, 30 scenarios); `front-pages` (new rows of the page list); `front-access` (1 requirement, 7 scenarios). Each scenario has WHEN and THEN.
- [x] 2. Names exist — `FormField`, `CtaButton`, `getErrorMessage()` and `ROUTE_ACCESS` exist. Change `261230-1539` makes `GoogleButton`. The other names are marked NEW.
- [x] 3. No conflict — it modifies "Sign-in page" after change `261230-1539`, with the text of that change.
- [x] 4. Decisions — EP1: "Sign-in page" and "Form with the email and the password". EP2, EP3: "Form for the email". EP4: "Step of the password". EP5, EP7 to EP9: "Step of the code". EP6: "Text of a code". EP10: "Line about the terms". EP11: "Form with the email and the password" and "Step of the password".
- [x] 5. Tests — unit tests of the front app check the scenarios. 1 scenario has the `(journey)` mark.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense; no new term.
- [x] 8. Description — a feature explanation with the business need. No history of the work.
- [x] 9. Change ID — `261230-1540` is the only folder with this ID.
- [x] 10. Diagrams — 1 flowchart, rendered with Mermaid.
- [x] 11. Security scenarios — the pages have no data of a customer. The endpoints have their scenarios in the changes of the back app. SEC-04.6 and SEC-04.15 have scenarios.
- [x] 12. Helpers — `parseEmailCode()` is feature code of the sign-in. No new helper.
