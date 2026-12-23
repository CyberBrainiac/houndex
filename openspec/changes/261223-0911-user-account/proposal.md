# 261223-0911 — User account tables and API

Status: Implemented
Type: Feature
Depends on: none
Decisions: UA1–UA8 (`design.md` §1)

## Description

The system keeps one account for each customer: the email, the name and the roles. A signed-in customer can read the account and delete it with all its data.
Today the database has no table for a customer, so no search request and no vacancy status can have an owner.

## What changes

- NEW table `app_user`: the main data of a customer (UA1–UA4).
- NEW table `user_identity`: the link between a customer and a sign-in provider (UA5).
- NEW `UserAccountService.signIn(profile)`: finds or creates the customer of a provider profile. The sign-in change calls it (UA6).
- NEW endpoint `GET /me` (UA7).
- NEW endpoint `DELETE /me` (UA8).

## Impact

| Area      | Items                                                                                                                                                                                                                                                        |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Endpoints | NEW `GET /me`, NEW `DELETE /me` (session)                                                                                                                                                                                                                    |
| Files     | `apps/back/prisma/schema.prisma`, NEW `apps/back/src/user-account/` (`user-account.module.ts`, `user-account.controller.ts`, `user-account.service.ts`), `apps/back/src/app.module.ts`, NEW `packages/shared/src/account.ts`, `packages/shared/src/index.ts` |
| Tests     | NEW `apps/back/test/user-account.db-spec.ts`                                                                                                                                                                                                                 |
| Docs      | `openspec/project.md` §3, `openspec/README.md` §10, `docs/user-data-architecture.md`                                                                                                                                                                         |
| Database  | NEW enums `UserRole`, `IdentityProvider`; NEW tables `app_user`, `user_identity`                                                                                                                                                                             |
| Front app | No change. `getSession()` and `deleteAccount()` use the endpoints after the sign-in change.                                                                                                                                                                  |

The endpoints answer `401` until the sign-in change replaces `NoSessionVerifier`. The tests use a mock `SessionVerifier`.

## Validation

- [x] 1. Requirements and scenarios — capability `user-account` (NEW): 3 ADDED requirements, 11 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `SessionUser`, `SESSION_VERIFIER`, `createTestApp()` and `@CurrentUser()` exist. The tables, the enums, the module, the endpoints and `Account` are marked NEW.
- [x] 3. No conflict — no open change has these tables or routes.
- [x] 4. Decisions — UA1, UA2, UA4: the migration task and "First sign-in creates the customer". UA3, UA5, UA6: "Customer of a provider profile". UA7: "Read the account". UA8: "Delete the account".
- [x] 5. Tests — database tests, with supertest for the endpoints. No `(journey)` mark.
- [x] 6. Migration — one migration with `migration.sql` and `down.sql`.
- [x] 7. Writing rules — no banned word, active voice, present tense. The new terms are in the glossary task.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261223-0911` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — SEC-01.3, SEC-01.5, SEC-01.12 and SEC-10.2 have scenarios. The endpoints have no object ID and no body, so the other two cases do not apply.
- [x] 12. Helpers — no new helper.
