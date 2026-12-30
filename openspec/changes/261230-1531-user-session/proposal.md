# 261230-1531 — Sessions of the customers

Status: Draft
Type: Feature
Depends on: none
Decisions: US1–US11 (`design.md` §1)

## Description

The back app keeps a session for each browser of a customer. The session ends by itself after a time, and the customer can end it on one device or on all devices.
Today the back app knows only the session of the developer. A sign-in has no place to save who the person is.

## What changes

- NEW table `user_session` (US1, US2).
- NEW `SessionService`: starts and ends a session. The changes of the sign-in call it (US3, US4).
- NEW `DbSessionVerifier`: gives the session user of the cookie `__Host-session` (US5, US6).
- NEW endpoints `POST /auth/sign-out` and `POST /auth/sign-out-all` (US7).
- Each response of the back app has `Cache-Control: no-store` (US8).
- A session can end soon, for a shared computer (US11).
- NEW daily job that deletes the ended sessions (US9).
- In development, the session of the developer stays, next to the real sessions (US10).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                                                 |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | NEW `POST /auth/sign-out`, NEW `POST /auth/sign-out-all` (session)                                                                                                                                                                                                                                                    |
| Files     | `apps/back/prisma/schema.prisma`, NEW `apps/back/src/common/cookie.ts`, NEW `apps/back/src/user-session/`, NEW `apps/back/src/auth-cleanup/auth-cleanup.job.ts`, `apps/back/src/common/auth/dev-admin-verifier.ts`, `apps/back/src/app.module.ts`, `apps/back/src/worker.module.ts`, `apps/back/src/configure-app.ts` |
| Tests     | NEW `apps/back/test/user-session.db-spec.ts`, NEW `apps/back/test/auth-cleanup.db-spec.ts`, NEW `apps/back/src/common/cookie.spec.ts`, `apps/back/test/dev-session.db-spec.ts`, `apps/back/test/http-security.e2e-spec.ts`                                                                                            |
| Docs      | `docs/auth-architecture.md`, `docs/user-data-architecture.md`, `docs/general-utility.md`, `openspec/project.md` §3, §4, `openspec/README.md` §10                                                                                                                                                                      |
| Database  | NEW table `user_session`                                                                                                                                                                                                                                                                                              |
| Front app | No change. The front app keeps the name of the cookie. Change `261230-1541` calls the new endpoints.                                                                                                                                                                                                                  |

## Validation

- [x] 1. Requirements and scenarios — `access-control` (1 requirement, 11 scenarios); `user-session` (5 requirements, 24 scenarios); `http-security` (1 requirement, 1 scenario). Each scenario has WHEN and THEN.
- [x] 2. Names exist — `DevAdminVerifier`, `createSessionVerifier()`, `DailyMaintenanceJob`, `configureApp()` and `createTestApp()` exist. The other names are marked NEW.
- [x] 3. No conflict — change `261230-1536` adds the old email codes to `AuthCleanupJob` in a requirement of its own.
- [x] 4. Decisions — US1, US3: "Start of a session". US2, US5, US6: "Check of a session". US4: the task of `SessionService` and "Restore ends all sessions" of change `261230-1537`. US7: "End of a session". US8: "No saved copy of a response". US9: "Old sessions are deleted". US10: "Admin session in development". US11: "Session of a shared computer".
- [x] 5. Tests — unit tests and database tests check all scenarios. No `(journey)` mark.
- [x] 6. Migration — one migration for `user_session`. The old code does not read the new table.
- [x] 7. Writing rules — no banned word, active voice, present tense; new terms are in the glossary task.
- [x] 8. Description — a feature explanation with the business need. No history of the work.
- [x] 9. Change ID — `261230-1531` is the only folder with this ID.
- [x] 10. Diagrams — 1 flowchart, rendered with Mermaid.
- [x] 11. Security scenarios — SEC-01.3, SEC-01.12, SEC-04.7, SEC-04.9 and SEC-04.13 have scenarios. The two endpoints have no body and no object ID.
- [x] 12. Helpers — NEW `readCookie()` has a row task.
