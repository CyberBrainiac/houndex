# 261226-1423 — Release from GitHub

Status: Implemented
Type: Feature
Depends on: 261226-1421 (the published images), 261226-1422 (`gate.sh`)
Decisions: DW1–DW7 (`design.md` §1)

## Description

A merge into `main` releases the new version to the server with no work by hand. A developer can also start a release of any commit of `main` in GitHub, for example to go back to an older version.
Today nothing connects GitHub with the server.

## What changes

- NEW workflow `deploy.yml`: it sends the commit to the server and checks the public address (DW1–DW5).
- NEW CI job `deploy` for `main`: it starts this workflow after the images are ready (DW6).
- The GitHub variable `DEPLOY_ENABLED` turns the automatic release on and off (DW7).

## Impact

| Area      | Items                                                                                                                                                    |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                                                                |
| Files     | NEW `.github/workflows/deploy.yml`, `.github/workflows/ci.yml`                                                                                           |
| Tests     | `scripts/ci-config.test.mjs`                                                                                                                             |
| GitHub    | NEW environment `production` with 4 secrets, NEW variable `DEPLOY_ENABLED`, a branch rule for `main` (the developer makes them)                          |
| Docs      | `docs/deployment.md` (status, §3, §4, §6), `README.md` (git flow), `docs/server-setup.md` §7, `docs/security.md` §6 (SEC-06.9), `openspec/project.md` §8 |
| Database  | No change                                                                                                                                                |
| Front app | No change on the screen                                                                                                                                  |

## Validation

- [x] 1. Requirements and scenarios — `release`: 3 ADDED requirements with 9 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `ci.yml` and `GET /health` exist. The job `images` and `gate.sh` come from changes in `Depends on`. `deploy.yml`, the job `deploy`, the environment and the variable are marked NEW.
- [x] 3. No conflict — the requirements of change `261226-1422` do not change. Change `261226-1421` also changes `ci.yml`, and this change comes after it.
- [x] 4. Decisions — DW1, DW2, DW4: "Release by hand". DW3: "Safe connection to the server". DW5: "Release by hand". DW6, DW7: "Release after a merge".
- [x] 5. Tests — `node:test` checks the text of the workflows. The first run on GitHub checks the connection: `tasks.md` group 3.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. The terms come from change `261226-1422`.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261226-1423` is the only folder with this ID.
- [x] 10. Diagrams — one `sequenceDiagram` in `design.md` §2 follows `diagrams.md`.
- [x] 11. Security scenarios — no endpoint. The scenarios have the rule IDs SEC-06.8 and SEC-07.1.
- [x] 12. Helpers — no helper fits.
