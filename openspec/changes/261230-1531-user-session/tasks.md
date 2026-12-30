# Tasks — 261230-1531 Sessions of the customers

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] NEW `apps/back/test/user-session.db-spec.ts` — "Start of a session", "Check of a session", "Session of a shared computer", "End of a session". A test-only controller calls `SessionService.start()`.
- [ ] NEW `apps/back/test/auth-cleanup.db-spec.ts` — "Old sessions are deleted".
- [ ] NEW `apps/back/src/common/cookie.spec.ts` — `readCookie()`: the first, the last and a missing cookie.
- [ ] `apps/back/test/dev-session.db-spec.ts` — the new scenario of "Admin session in development".
- [ ] `apps/back/test/http-security.e2e-spec.ts` — "No saved copy of a response".

Run `pnpm --filter back test:db session`. Expected failure: `session.service.ts` does not exist.

## 2. Code (step 5)

- [ ] `apps/back/prisma/schema.prisma` — model `UserSession` (`user_session`) (`design.md` §2) (US1, US2).
- [ ] Run `pnpm --filter back db:migrate --name user_session`. Write `down.sql` and check it on the test database.
- [ ] NEW `apps/back/src/common/cookie.ts` — `readCookie()`. Use it in `dev-admin-verifier.ts` too.
- [ ] NEW `apps/back/src/user-session/session.service.ts` — `start()`, `end()`, `endAll()` (US1, US3, US4, US11).
- [ ] NEW `apps/back/src/user-session/db-session-verifier.ts` — `design.md` §3 (US5, US6, US11).
- [ ] NEW `apps/back/src/user-session/session.controller.ts` — `POST /auth/sign-out`, `POST /auth/sign-out-all` (US7).
- [ ] NEW `apps/back/src/user-session/user-session.module.ts` — exports `SessionService`. Import it in `app.module.ts`.
- [ ] `apps/back/src/app.module.ts` — `createSessionVerifier()` gives `DbSessionVerifier`. In development with `DEV_ADMIN_TOKEN`, it gives `DevAdminVerifier` with `DbSessionVerifier` as the next verifier (US10). Delete `NoSessionVerifier`.
- [ ] `apps/back/src/common/auth/dev-admin-verifier.ts` — the next verifier. Remove the comment that the sign-in change deletes the class (US10).
- [ ] `apps/back/src/configure-app.ts` — `Cache-Control: no-store` (US8).
- [ ] NEW `apps/back/src/auth-cleanup/auth-cleanup.job.ts` — statements of at most 500 rows, as `DailyMaintenanceJob`. Add the job to `workerHandlers()` (US9).
- [ ] `docs/general-utility.md` — the row of `readCookie()`.
- [ ] `openspec/project.md` §3 and §4 — the new folders and the row "Session verifier".
- [ ] `openspec/README.md` §10 — the term "User session" (one `user_session` row: the sign-in of a customer in one browser) with `(NEW in change 261230-1531)`.
- [ ] `docs/user-data-architecture.md`, `docs/auth-architecture.md` — the table and the status of the sessions.
- [ ] At the archive (README §9): make `openspec/specs/user-session/spec.md`. Update `access-control` and `http-security`.

## 3. Checks

```bash
pnpm --filter back test
```

```bash
pnpm --filter back test:e2e
```

```bash
pnpm --filter back test:db
```

```bash
pnpm lint
```

```bash
pnpm build
```

```bash
pnpm security:check
```

```bash
pnpm helpers:check
```
