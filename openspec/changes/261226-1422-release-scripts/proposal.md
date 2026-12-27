# 261226-1422 — Release scripts of the server

Status: Implemented
Type: Feature
Depends on: 261226-1420 (`deploy/compose.yaml`), 261226-1421 (the published images)
Decisions: RS1–RS11 (`design.md` §1)

## Description

One command on the server releases a commit of `main`: it gets the images, copies the database, applies the migrations and starts the new containers. When the new version does not work, the server starts the previous version again.
The SSH key of GitHub can start only this command, and only for a commit that is on `main`.
Today a developer must do each step by hand.

## What changes

- NEW `deploy/gate.sh`: the only command of the deploy key. It checks the commit and goes back after a failed release (RS1–RS4).
- NEW `deploy/release.sh`: the steps of one release (RS5–RS7).
- NEW `deploy/restore.sh`: puts a database copy back (RS8).
- NEW `deploy/setup.sh`: prepares the server one time (RS9).
- NEW `deploy/compose.sh`: runs `docker compose` with the released commit, for the work by hand (RS10).

## Impact

| Area      | Items                                                                                                                                                                      |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                                                                                  |
| Files     | NEW `deploy/gate.sh`, `deploy/release.sh`, `deploy/restore.sh`, `deploy/setup.sh`, `deploy/compose.sh`, `deploy/lib.sh`                                                    |
| Tests     | NEW `scripts/release.test.mjs`, NEW `scripts/docker/restore.test.mjs`                                                                                                      |
| Server    | NEW `/srv/houndex/repo`, `/srv/houndex/bin/gate.sh`, `/srv/houndex/backups/`, `/srv/houndex/release`, one line in `authorized_keys` of `deploy`, the journald drop-in file |
| Docs      | `docs/deployment.md`, `docs/server-setup.md` §3 and §7, `docs/security.md` §5, `openspec/project.md` §3 and §6 (the rule of a migration), `openspec/README.md` §8 item 6   |
| Database  | No new table. A release makes a copy of the database                                                                                                                       |
| Front app | No change on the screen                                                                                                                                                    |

## Validation

- [x] 1. Requirements and scenarios — `release` (NEW): 6 ADDED requirements with 20 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `deploy/compose.yaml`, the image `migrate`, `GET /health` with `version`, the user `deploy` and `postgres.env` exist or come from a change in `Depends on`. The scripts and the tests are marked NEW.
- [x] 3. No conflict — change `261226-1423` adds other requirements to `release` and comes after this change.
- [x] 4. Decisions — RS1, RS2: "Accepted commits". RS3, RS4: "Return to the previous version". RS5, RS6: "Steps of a release". RS7: "Database copies". RS8: "Restore of a database copy". RS9: "Server setup". RS10, RS11: tasks.
- [x] 5. Tests — `node:test` checks all scenarios. The scenarios of the restore need Docker for a real PostgreSQL: `pnpm test:docker` runs them. The tests of the Bash scripts skip on Windows, and CI runs them.
- [x] 6. Migration — none (no new table).
- [x] 7. Writing rules — no banned word, active voice, present tense. The new terms "Release", "Gate script" and "Database copy" are in the glossary.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261226-1422` is the only folder with this ID.
- [x] 10. Diagrams — one `flowchart TD` in `design.md` §2 follows `diagrams.md`.
- [x] 11. Security scenarios — no endpoint. The scenarios have the rule IDs SEC-05.13 (NEW) and SEC-07.1.
- [x] 12. Helpers — no helper fits: the scripts are Bash, because the server has no Node.js.
