# 261223-1514 — Development session

Status: Implemented
Type: Feature
Depends on: none
Decisions: DS1–DS10 (`design.md` §1)

## Description

In development, a developer signs in to the front app with one button. The front app then calls the back app as a customer and as an admin.
Today the front app has only a demo session, which gives no access to the back app. The back app has no session for a browser, and the development admin has no account.

## What changes

- The back app accepts `DEV_ADMIN_TOKEN` also in the session cookie `__Host-session` (DS1, DS2).
- The development admin has an account, so the endpoints of a customer work too (DS3).
- The browser sends the session cookie with each call to the back app (DS4).
- The front app reads the session from `GET /me` (DS5, DS6).
- The sign-in page has the button `Continue as the developer` in development (DS7).
- The demo mode and its two sessions go away (DS8). The pages keep the demo data until change `261223-1515`.
- NEW mock back app for the tests of the front app (DS9).

## Impact

| Area       | Items                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints  | No new endpoint. In development, all endpoints accept the session cookie.                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Files      | `apps/back/src/common/auth/dev-admin-verifier.ts`, `apps/back/src/app.module.ts`, `apps/back/src/configure-app.ts`, `apps/front/src/lib/api/client.ts`, `apps/front/src/lib/session/session.ts`, `apps/front/src/lib/session/actions.ts`, `apps/front/src/lib/env.ts`, `apps/front/src/app/(public)/layout.tsx`, `apps/front/src/app/(public)/page.tsx`, `apps/front/src/app/(public)/sign-in/page.tsx`, `apps/front/src/app/(protected)/layout.tsx`, `apps/front/playwright.config.ts`, `turbo.json`, the 2 files `.env.example` |
| Tests      | `dev-admin-verifier.spec.ts`, `access-control.e2e-spec.ts`, NEW `apps/back/test/dev-session.db-spec.ts`, `cors.e2e-spec.ts`, `client.spec.ts`, `env.spec.ts`, `session.spec.ts`, `actions.spec.ts`, the specs of the sign-in page, the layouts and the pages, NEW `apps/front/src/test/mock-back-app.ts`, NEW `apps/front/journey/mock-back-app.ts`, the journey tests                                                                                                                                                            |
| Docs       | `README.md` "Running the Project", `docs/security.md` §4, `docs/api-layer-client.md` §9, `docs/user-data-architecture.md` §7, `openspec/project.md` §3, §4, §8, `openspec/README.md` §10                                                                                                                                                                                                                                                                                                                                          |
| Database   | No migration. In development, the back app adds one `app_user` row.                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Production | No session exists, as today. The front app shows `Sign-in is not available yet.`                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

## Validation

- [x] 1. Requirements and scenarios — 6 deltas: 4 ADDED requirements with 13 scenarios, 8 MODIFIED, 3 REMOVED with a reason. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `DevAdminVerifier`, `createSessionVerifier()`, `getSession()`, `endSession()`, `signInTarget()`, `crossSite()` and `createTestApp()` exist. The other names are marked NEW.
- [x] 3. No conflict — change `261223-1515` removes "Demo notice" after this change modifies it. No other open change modifies these requirements.
- [x] 4. Decisions — DS1, DS2, DS3: "Admin session in development". DS4: "Requests from the front app", "Request URL and headers". DS5: "Session of the back app". DS6: "Session of a public page". DS7: "Sign-in page", "Start of a development session", "Development token of the front app". DS8: the REMOVED requirements and "Demo notice". DS9: the tasks of the mock back app. DS10: the task of `openspec/project.md` §4.
- [x] 5. Tests — unit, e2e and database tests check the scenarios. 4 scenarios have the `(journey)` mark.
- [x] 6. Migration — none. The back app adds the row of the development admin at a request.
- [x] 7. Writing rules — no banned word, active voice, present tense. The new terms are in the glossary task.
- [x] 8. Description — a feature explanation and the limit of today, with no history of the work.
- [x] 9. Change ID — `261223-1514` is the only folder with this ID.
- [x] 10. Diagrams — 1 sequence diagram.
- [x] 11. Security scenarios — SEC-01.3, SEC-01.7, SEC-01.12, SEC-03.7, SEC-03.13, SEC-04.6, SEC-04.11, SEC-07.3 and SEC-10.2 have scenarios. The change has no new endpoint.
- [x] 12. Helpers — uses `signInTarget()` and `isDevelopment()`. No new helper.
