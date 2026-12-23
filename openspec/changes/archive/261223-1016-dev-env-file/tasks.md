# Tasks — 261223-1016 Env file of the back app in development

## 1. Unit tests (step 4)

Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `scripts/repo-config.test.mjs` — requirement "Env variables of the dev task".
- [x] `apps/back/src/common/config/load-env-file.spec.ts` (NEW) — requirement "Env file in development".
- [x] `apps/back/src/common/config/env.spec.ts` — requirement "Env example of the back app".

Run the tests. They must fail for the expected reason: `load-env-file.ts` does not exist, `turbo.json` has no `passThroughEnv`, and the example has empty values.

## 2. Code (step 5)

- [x] `apps/back/src/common/config/load-env-file.ts` (NEW) — `loadEnvFile()` (DE1, DE2).
- [x] `apps/back/src/main.ts`, `apps/back/src/worker-bootstrap.ts` — call `loadEnvFile()` before `parseEnv()` (DE1).
- [x] `turbo.json` — `passThroughEnv` of the task `dev` (DE3).
- [x] `apps/back/.env.example` — optional variables as comments with their defaults (DE4).
- [x] `apps/back/prisma.config.ts` — correct the comment about the back app.
- [x] `README.md` "Database", `openspec/project.md` §8, `CLAUDE.md`, `docs/security.md` SEC-07.1 — the new behavior.
- [x] Run `pnpm dev` with `DATABASE_URL` in `apps/back/.env` only, and then in the shell only. The back app starts each time.
- [x] At the archive (README §9): merge both deltas into `openspec/specs/`.

## 3. Checks

```bash
pnpm test:scripts
```

```bash
pnpm --filter back test
```

```bash
pnpm security:check
```

```bash
pnpm build
```

```bash
pnpm lint
```

## 4. Results

Step 4 (before the code): the 2 tests of the example and of the task `dev` failed for the expected reason.

Step 5 (after the code):

- `pnpm --filter back test`: 285 passed. `test:e2e`: 53 passed. `test:db`: 77 passed. `pnpm test:scripts`: 46 passed.
- `pnpm security:check`, `pnpm helpers:check`, `pnpm build` and `pnpm lint` passed.
- `pnpm dev` started the back app with `DATABASE_URL` in the file only, and in the shell only with no file. `PORT` of the shell won over `PORT` of the file.
- `dev:worker` started with the file only. `start:prod` did not read the file and stopped with an `EnvError` for `DATABASE_URL`.
- The option `--env-file .env` of `nest start` stopped `pnpm dev` when the file did not exist (DE1).
