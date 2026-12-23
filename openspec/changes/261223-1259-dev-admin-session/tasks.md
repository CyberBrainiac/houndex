# Tasks — 261223-1259 Admin session in development

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] NEW `apps/back/src/common/auth/dev-admin-verifier.spec.ts` — "Admin session in development": the scenario "Verifier gives the development admin".
- [ ] `apps/back/test/access-control.e2e-spec.ts` — the other scenarios of "Admin session in development". Set the env variables with `vi.stubEnv()`, then call `createTestApp()` with no `verifier`.
- [ ] `apps/back/src/common/config/env.spec.ts` — "Development admin token variable".

Run `pnpm --filter back test dev-admin-verifier env` and `pnpm --filter back test:e2e access-control`. Expected failure: `dev-admin-verifier.ts` does not exist, `parseEnv()` does not know the variable, and the admin route returns `401`.

## 2. Code (step 5)

- [ ] `apps/back/src/common/config/env.ts` — `DEV_ADMIN_TOKEN` in the schema, with a fixed message (DA1).
- [ ] `apps/back/.env.example` — `# DEV_ADMIN_TOKEN=` with a comment. No value (SEC-07.1).
- [ ] `turbo.json` — `DEV_ADMIN_TOKEN` in `passThroughEnv` of the task `dev`.
- [ ] NEW `apps/back/src/common/auth/dev-admin-verifier.ts` — `DevAdminVerifier` (DA2, DA3).
- [ ] `apps/back/src/app.module.ts` — the factory of `SESSION_VERIFIER` (DA4).
- [ ] `README.md` "Running the Project" — the steps of `design.md` §2.
- [ ] `openspec/project.md` §4 — the row "Session verifier": the factory, and what the sign-in change deletes (DA5). §8 — the variable.
- [ ] `openspec/README.md` §10 — the term "Development admin" with `(NEW in change 261223-1259)`.
- [ ] `docs/security.md` §4 — the development admin and its two conditions.
- [ ] `docs/user-data-architecture.md` — the row "Sign-in with Google": the admin endpoints work in development with the token.
- [ ] At the archive (README §9): merge the deltas into `access-control` and `back-config`.

## 3. Checks

```bash
pnpm --filter back test
```

```bash
pnpm --filter back test:e2e
```

```bash
pnpm test:scripts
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

## Results

- Before the code: 3 test files failed. `dev-admin-verifier.ts` did not exist, `parseEnv()` did not know `DEV_ADMIN_TOKEN`, and `GET /probe/admin` with the token returned `401`.
- After the code: the unit tests of the back app (288), the e2e tests (57), `pnpm test:scripts` (47), the lint, the build and `pnpm security:check` (0 errors) pass.
