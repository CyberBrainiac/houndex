# 261230-1532 — Google sign-in in the back app

Status: Draft
Type: Feature
Depends on: 261230-1531 (`SessionService`)
Decisions: GS1–GS9 (`design.md` §1)

## Description

A person signs in with a Google account. The browser gets a signed text from Google, the ID token. The back app checks it and starts a session.
Google confirms the email, so the person needs no code and no new password.

## What changes

- NEW endpoint `POST /auth/google/nonce` (GS1, GS2).
- NEW endpoint `POST /auth/google` with the ID token (GS3–GS6).
- NEW env variable `GOOGLE_CLIENT_ID` (GS7).
- The account keeps the email in lowercase, and has a name also when Google gives none (GS8).
- The security rule SEC-04.14 permits the ID token flow of the Google button (GS9).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                                                             |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | NEW `POST /auth/google/nonce`, NEW `POST /auth/google` (public)                                                                                                                                                                                                                                                                   |
| Files     | NEW `apps/back/src/google-sign-in/`, `apps/back/src/user-account/user-account.service.ts`, `apps/back/src/common/outbound/allowed-hosts.ts`, `apps/back/src/common/config/env.ts`, `apps/back/src/app.module.ts`, `apps/back/.env.example`, `turbo.json`, `packages/shared/src/account.ts`, `packages/shared/src/utils/string.ts` |
| Packages  | NEW `google-auth-library` 11 in `apps/back`                                                                                                                                                                                                                                                                                       |
| Tests     | NEW `apps/back/src/google-sign-in/google-token.service.spec.ts`, NEW `apps/back/test/google-sign-in.db-spec.ts`, `apps/back/test/user-account.db-spec.ts`, `apps/back/src/common/config/env.spec.ts`, `packages/shared/src/utils/string.spec.ts`                                                                                  |
| Docs      | `docs/security.md` (SEC-04.14), `docs/auth-architecture.md`, `docs/deployment.md`, `docs/general-utility.md`, `openspec/project.md` §3, §8, `openspec/README.md` §10                                                                                                                                                              |
| Database  | No change                                                                                                                                                                                                                                                                                                                         |
| Front app | No change. Change `261230-1539` adds the button.                                                                                                                                                                                                                                                                                  |

## Validation

- [x] 1. Requirements and scenarios — `back-config` (1 requirement, 3 scenarios); `user-account` (1 requirement, 6 scenarios); `google-sign-in` (3 requirements, 15 scenarios). Each scenario has WHEN and THEN.
- [x] 2. Names exist — `UserAccountService.signIn()`, `safeFetch()`, `ALLOWED_HOSTS` and `parseEnv()` exist. `fetchImplementation` and `getFederatedSignonCertsAsync()` are in `google-auth-library` 11.4.1. The other names are marked NEW.
- [x] 3. No conflict — change `261230-1538` modifies "Customer of a provider profile" after this change.
- [x] 4. Decisions — GS1, GS2, GS7: "Nonce of a Google sign-in". GS3 to GS6: "Check of the ID token". GS8: "Customer of a provider profile". GS9: the task of `docs/security.md`.
- [x] 5. Tests — unit tests and database tests check all scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense; new terms are in the glossary task.
- [x] 8. Description — a feature explanation with the business need. No history of the work.
- [x] 9. Change ID — `261230-1532` is the only folder with this ID.
- [x] 10. Diagrams — no diagram in the change.
- [x] 11. Security scenarios — wrong body, cross-site request, rate limit and the wrong ID tokens have scenarios. The endpoints are public: the ID token takes the place of the session.
- [x] 12. Helpers — NEW `emailName()` has a row task.
