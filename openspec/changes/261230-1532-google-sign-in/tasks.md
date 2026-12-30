# Tasks — 261230-1532 Google sign-in in the back app

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name. The tests sign the ID tokens with their own key and give the public key to the library, so they send no request to Google.

- [ ] NEW `apps/back/src/google-sign-in/google-token.service.spec.ts` — "Check of the ID token".
- [ ] NEW `apps/back/test/google-sign-in.db-spec.ts` — "Nonce of a Google sign-in", "Google sign-in".
- [ ] `apps/back/test/user-account.db-spec.ts` — "Customer of a provider profile".
- [ ] `apps/back/src/common/config/env.spec.ts` — "Google client ID variable".
- [ ] `packages/shared/src/utils/string.spec.ts` — `emailName()`.

Run `pnpm --filter back test google` and `pnpm --filter back test:db google`. Expected failure: the module does not exist, and the endpoints return `404`.

## 2. Code (step 5)

- [ ] `apps/back/package.json` — `google-auth-library` 11.
- [ ] `apps/back/src/common/config/env.ts`, `apps/back/.env.example`, `turbo.json` — `GOOGLE_CLIENT_ID` (GS7).
- [ ] `apps/back/src/common/outbound/allowed-hosts.ts` — `www.googleapis.com` (GS4).
- [ ] `packages/shared/src/account.ts`, `packages/shared/src/utils/string.ts` — `design.md` §3.
- [ ] NEW `apps/back/src/google-sign-in/google-token.service.ts` — `design.md` §2 (GS3–GS6).
- [ ] NEW `apps/back/src/google-sign-in/google-sign-in.controller.ts`, NEW `dto/google-sign-in.dto.ts`, NEW `google-sign-in.module.ts` — the two endpoints with `@Public()` and `@Throttle()` (GS1, GS2). Import the module in `app.module.ts`.
- [ ] `apps/back/src/user-account/user-account.service.ts` — the lowercase email, the name and `newAccount` (GS8).
- [ ] `docs/security.md` — SEC-04.14 (GS9).
- [ ] `docs/general-utility.md` — the row of `emailName()`.
- [ ] `openspec/project.md` §3 and §8, `docs/deployment.md` — the module and `GOOGLE_CLIENT_ID` in `app.env`.
- [ ] `openspec/README.md` §10 — the terms "ID token" (the text that Google signs: it tells who the person is) and "Google nonce" (a random value that connects an ID token with one browser) with `(NEW in change 261230-1532)`.
- [ ] `docs/auth-architecture.md` — the status of the Google sign-in.
- [ ] At the archive (README §9): make `openspec/specs/google-sign-in/spec.md`. Update `user-account` and `back-config`.

## 3. Checks

```bash
pnpm --filter @repo/shared test
```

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
