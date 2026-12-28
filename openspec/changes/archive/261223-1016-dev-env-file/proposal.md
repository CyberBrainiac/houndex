# 261223-1016 — Env file of the back app in development

Status: Archived
Type: Feature, bug fix
Depends on: none
Decisions: DE1–DE4 (`design.md` §1)

## Description

The back app and the worker get their env variables from `apps/back/.env` when a developer starts them in development. Today the developer sets `DATABASE_URL` again in each shell.

| #   | Actual behavior                                                                                                                 | Expected behavior                                           | Risk   |
| --- | ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ------ |
| 1   | A developer sets `DATABASE_URL` in the shell and runs `pnpm dev`. The back app stops, because it does not get the variable.     | The back app gets each variable of the shell.               | Medium |
| 2   | A developer copies `apps/back/.env.example` and sets `DATABASE_URL`. The empty values of the other variables stop the back app. | The copy works, and the other variables get their defaults. | Medium |

## What changes

- In development, the back app and the worker load `apps/back/.env`. Outside development, they load no env file (DE1, DE2).
- `pnpm dev` gives the env variables of the shell to the apps (DE3).
- `apps/back/.env.example` shows each optional variable as a comment with its default (DE4).

## Impact

| Area       | Items                                                                                                                                                                                            |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Endpoints  | No change                                                                                                                                                                                        |
| Files      | NEW `apps/back/src/common/config/load-env-file.ts`, `apps/back/src/main.ts`, `apps/back/src/worker-bootstrap.ts`, `turbo.json`, `apps/back/.env.example`, `apps/back/prisma.config.ts` (comment) |
| Tests      | NEW `apps/back/src/common/config/load-env-file.spec.ts`, `scripts/repo-config.test.mjs`, `apps/back/src/common/config/env.spec.ts`                                                               |
| Docs       | `README.md` "Database", `openspec/project.md` §8, `CLAUDE.md`, `docs/security.md` (SEC-07.1)                                                                                                     |
| Database   | No change                                                                                                                                                                                        |
| Front app  | No change. Next.js already loads `apps/front/.env.local`.                                                                                                                                        |
| Production | No change. The deploy sets the variables.                                                                                                                                                        |

## Validation

- [x] 1. Requirements and scenarios — 3 ADDED requirements with 6 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — all files exist, except the files of `loadEnvFile()`, which are marked NEW.
- [x] 3. No conflict — no open change modifies `back-config` or `repo-config`. DE1 replaces the decision EV4 of change `261207-1139` for development.
- [x] 4. Decisions — DE1, DE2: "Env file in development". DE3: "Env variables of the dev task". DE4: "Env example of the back app".
- [x] 5. Tests — unit tests check all scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. No new term.
- [x] 8. Description — a feature explanation and a bug report with no history of the work.
- [x] 9. Change ID — `261223-1016` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — no new endpoint, Server Action or page.
- [x] 12. Helpers — `loadEnvFile()` uses the helper `isDevelopment()`. No new helper for the index: the function is a startup step.
