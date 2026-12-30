# 261230-1539 — Google button on the sign-in page

Status: Draft
Type: Feature
Depends on: 261230-1531 (`user_session`), 261230-1532 (`POST /auth/google`), 261230-1542 (accounts with no name)
Implements (front only): 261230-1532
Decisions: GB1–GB10 (`design.md` §1)

## Description

A person clicks `Continue with Google` on the sign-in page and is signed in. A small window of Google opens for the choice of the account.
The button is a script and a frame of Google. So the security headers of the front app get exact exceptions for Google, and all other sites stay blocked.

## What changes

- NEW component `GoogleButton` (GB1–GB5).
- The policy of the pages permits the frame, the requests and the styles of the Google button (GB6).
- The header `Cross-Origin-Opener-Policy` is `same-origin-allow-popups` (GB7).
- A new customer goes to the form of the first search request (GB8).
- NEW checkbox `Remember me on this device` (GB10).
- The button of the developer stays in development, below the Google button (GB9).

## Impact

| Area      | Items                                                                                                                                                                                                                                                 |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No new endpoint. The browser calls `POST /auth/google/nonce` and `POST /auth/google`.                                                                                                                                                                 |
| Files     | NEW `apps/front/src/features/sign-in/`, `apps/front/src/app/(public)/sign-in/page.tsx`, `apps/front/src/lib/csp.ts`, `apps/front/src/lib/security-headers.ts`, `apps/front/src/lib/session/sign-in-target.ts`, `apps/front/src/test/mock-back-app.ts` |
| Tests     | NEW `google-button.spec.tsx`, `page.spec.tsx` of `/sign-in`, `csp.spec.ts`, `security-headers.spec.ts`, `sign-in-target.spec.ts`, `journey/csp.journey.ts`                                                                                            |
| Docs      | `docs/security.md` (SEC-05.8, SEC-05.9, SEC-06.10), `docs/auth-architecture.md`, `docs/development.md`, `openspec/project.md` §3                                                                                                                      |
| Database  | No change                                                                                                                                                                                                                                             |
| Front app | `/sign-in`                                                                                                                                                                                                                                            |

**Risk:** no test ran with the real site of Google yet. So the first task is a check with a small page on a PC (`tasks.md`, group 0).

## Validation

- [x] 1. Requirements and scenarios — `front-access` (2 requirements, 9 scenarios); `front-security` (3 requirements, 10 scenarios); `google-button` (2 requirements, 9 scenarios). Each scenario has WHEN and THEN.
- [x] 2. Names exist — `buildCsp()`, `SECURITY_HEADERS`, `signInTarget()`, `isDevSessionOn()` and `startDevSession()` exist. The other names are marked NEW.
- [x] 3. No conflict — change `261230-1540` modifies "Sign-in page" after this change.
- [x] 4. Decisions — GB1 to GB5: "Google button". GB6, GB7: the requirements of `front-security`. GB8: "Target after the sign-in". GB9: "Sign-in page". GB10: "Choice to remember the session".
- [x] 5. Tests — unit tests of the front app check the scenarios. 3 scenarios have the `(journey)` mark.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense; no new term.
- [x] 8. Description — a feature explanation with the business need. No history of the work.
- [x] 9. Change ID — `261230-1539` is the only folder with this ID.
- [x] 10. Diagrams — no diagram in the change.
- [x] 11. Security scenarios — the page has no data of a customer. SEC-01.7, SEC-03.7, SEC-04.6 and SEC-05.8 have scenarios.
- [x] 12. Helpers — uses `safeRedirectPath()` through `signInTarget()`. No new helper.
