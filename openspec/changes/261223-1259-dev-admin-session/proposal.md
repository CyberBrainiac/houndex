# 261223-1259 — Admin session in development

Status: Implemented
Type: Feature
Depends on: none
Decisions: DA1–DA5 (`design.md` §1)

## Description

In development, a developer can call the admin endpoints of the back app with a token from `apps/back/.env`.
Today no sign-in exists, so each admin endpoint returns `401 Unauthorized`, and only the tests can use it.

## What changes

- NEW optional env variable `DEV_ADMIN_TOKEN` (DA1).
- In development, a request with `Authorization: Bearer <DEV_ADMIN_TOKEN>` has an admin session (DA2, DA3).
- Outside development, the back app ignores the variable, and no request has a session (DA4).

## Impact

| Area       | Items                                                                                                                                                              |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Endpoints  | No new endpoint. `GET /admin/scrape-status` works in development.                                                                                                  |
| Files      | NEW `apps/back/src/common/auth/dev-admin-verifier.ts`, `apps/back/src/common/config/env.ts`, `apps/back/src/app.module.ts`, `apps/back/.env.example`, `turbo.json` |
| Tests      | NEW `apps/back/src/common/auth/dev-admin-verifier.spec.ts`, `apps/back/src/common/config/env.spec.ts`, `apps/back/test/access-control.e2e-spec.ts`                 |
| Docs       | `README.md` "Running the Project", `openspec/project.md` §4, §8, `openspec/README.md` §10, `docs/security.md` §4, `docs/user-data-architecture.md`                 |
| Database   | No change                                                                                                                                                          |
| Front app  | No change                                                                                                                                                          |
| Production | No change. The deploy does not set the variable.                                                                                                                   |

## Validation

- [x] 1. Requirements and scenarios — `access-control`: 1 ADDED requirement, 5 scenarios. `back-config`: 1 ADDED, 2 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `SessionVerifier`, `NoSessionVerifier`, `isDevelopment()`, `createTestApp()` and `ProbeController` exist. `DevAdminVerifier` and `DEV_ADMIN_TOKEN` are marked NEW.
- [x] 3. No conflict — no open change modifies `access-control` or `back-config`.
- [x] 4. Decisions — DA1: "Development admin token variable". DA2–DA4: "Admin session in development". DA5: the task of `openspec/project.md` §4.
- [x] 5. Tests — unit tests and `http` tests check all scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. The new term is in the glossary task.
- [x] 8. Description — a feature explanation and the limit of today, with no history of the work.
- [x] 9. Change ID — `261223-1259` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — no new endpoint. SEC-01.3, SEC-07.3 and SEC-10.2 have scenarios. The token compare (SEC-07.5) is a review check.
- [x] 12. Helpers — uses `isDevelopment()`. No new helper.
