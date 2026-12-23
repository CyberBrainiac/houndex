# 261223-1038 — Build cache and env files

Status: Archived
Type: Bug fix
Depends on: none
Decisions: none

## Description

| #   | Actual behavior                                                                                                                                       | Expected behavior                                | Risk   |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ------ |
| 1   | A developer changes `NEXT_PUBLIC_API_URL` in `apps/front/.env.local` and runs `pnpm build`. The build comes from the cache and calls the old address. | The front app builds again with the new address. | Medium |

## What changes

- The task `build` of `turbo.json` reads the env files of the app for its cache key. A change of an env file starts a new build.

## Impact

| Area      | Items                                                                                               |
| --------- | --------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                           |
| Files     | `turbo.json`                                                                                        |
| Tests     | `scripts/repo-config.test.mjs`                                                                      |
| Docs      | `CLAUDE.md`                                                                                         |
| Database  | No change                                                                                           |
| Front app | No change of the code                                                                               |
| Back app  | A change of `apps/back/.env` also starts a new build of the back app. The build takes some seconds. |

## Validation

- [x] 1. Requirements and scenarios — 1 ADDED requirement with 1 scenario in `repo-config`. It has WHEN and THEN.
- [x] 2. Names exist — all files exist. Nothing is NEW.
- [x] 3. No conflict — no open change modifies `repo-config`.
- [x] 4. Decisions — this change has no `design.md`.
- [x] 5. Tests — a unit test checks the scenario. No `(journey)` mark.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. No new term.
- [x] 8. Description — a bug report with no history of the work.
- [x] 9. Change ID — `261223-1038` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — no new endpoint, Server Action or page.
- [x] 12. Helpers — no new helper.
