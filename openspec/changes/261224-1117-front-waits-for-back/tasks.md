# Tasks — 261224-1117 Front app waits for the back app in development

## 1. Unit tests (step 4)

Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `scripts/wait-for-back.test.mjs` (NEW) — the scenarios of the wait.
- [x] `scripts/repo-config.test.mjs` — the scenario of the task `dev`.

Run the tests. They must fail for the expected reason: `wait-for-back.mjs` and `apps/front/turbo.json` do not exist.

## 2. Code (step 5)

- [x] `scripts/wait-for-back.mjs` (NEW) — `waitForBack()` and the command (SO2, SO3, SO4).
- [x] `apps/front/package.json` — the script `wait:back` (SO4).
- [x] `apps/front/turbo.json` (NEW) — the tasks `dev` and `wait:back` (SO1).
- [x] `README.md`, `openspec/project.md`, `CLAUDE.md` — the new behavior.
- [x] Run `pnpm dev` and open `/vacancies` at the first answer of the front app. The page has no network error.
- [x] At the archive (README §9): merge the delta into `openspec/specs/`.

## 3. Checks

```bash
pnpm test:scripts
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

Step 4 (before the code): the tests of both files failed for the expected reason. `apps/front/turbo.json` and `scripts/wait-for-back.mjs` did not exist.

Step 5 (after the code):

- `pnpm test:scripts`: 51 passed. `pnpm security:check`, `pnpm helpers:check`, `pnpm build` and `pnpm lint` passed.
- `pnpm dev`: the front app started after the line `Back is running`. The first `GET /vacancies` had no network error.
- With no `DATABASE_URL`, the back app did not start. The front app started after 60 seconds with the warning.
- `pnpm --filter front dev` started the front app at once.
