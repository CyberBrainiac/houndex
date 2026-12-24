# 261224-1117 — Front app waits for the back app in development

Status: Implemented
Type: Bug fix
Depends on: none
Decisions: SO1–SO4 (`design.md` §1)

## Description

| #   | Actual behavior                                                                                                                           | Expected behavior                                                                   | Risk |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ---- |
| 1   | A developer runs `pnpm dev` with a page of the front app open. The page shows "Cannot reach the server. Try again later." until a reload. | The front app starts when the back app can answer, so the page opens with no error. | Low  |

## What changes

- `pnpm dev` starts the front app after the health route of the back app answers (SO1, SO2).
- After 60 seconds with no answer, `pnpm dev` shows a warning and starts the front app (SO3).
- `pnpm --filter front dev` starts the front app at once, as before (SO1).

## Impact

| Area       | Items                                                                                                            |
| ---------- | ---------------------------------------------------------------------------------------------------------------- |
| Endpoints  | No change. The wait uses `GET /health`.                                                                          |
| Files      | NEW `scripts/wait-for-back.mjs`, NEW `apps/front/turbo.json`, `apps/front/package.json` (NEW script `wait:back`) |
| Tests      | NEW `scripts/wait-for-back.test.mjs`, `scripts/repo-config.test.mjs`                                             |
| Docs       | `README.md` "Running the Project", `openspec/project.md` §3 and §8, `CLAUDE.md`                                  |
| Database   | No change                                                                                                        |
| Production | No change. Only the task `dev` waits.                                                                            |

## Validation

- [x] 1. Requirements and scenarios — 1 ADDED requirement with 4 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `GET /health` and the task `dev` exist. The new files and the new script are marked NEW.
- [x] 3. No conflict — no open change modifies `repo-config`.
- [x] 4. Decisions — SO1–SO4 are in the requirement "Start order of the dev task".
- [x] 5. Tests — unit tests check all scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. No new term.
- [x] 8. Description — a bug report with no history of the work.
- [x] 9. Change ID — `261224-1117` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — no new endpoint, Server Action or page.
- [x] 12. Helpers — no helper fits. `waitForBack()` is a repository script, not a helper of the index.
