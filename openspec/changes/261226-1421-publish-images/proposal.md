# 261226-1421 — Published images of each commit of main

Status: Implemented
Type: Feature
Depends on: 261226-1418 (the audit passes), 261226-1420 (`pnpm docker:build`, `stack.test.mjs`)
Decisions: PI1–PI6 (`design.md` §1)

## Description

After each merge into `main`, CI builds the images of Houndex, tests them and pushes them to the GitHub Container Registry. The commit SHA is the tag, so each version of `main` has its own images.
Today CI builds the images only for a test and deletes them. The server cannot build them, because it has too little memory.

## What changes

- NEW CI job `images` for a push to `main`: build, test, push (PI1–PI4).
- The CI job `docker` runs only for a pull request (PI2).
- A new push to `main` does not cancel a running CI run of `main` (PI5).
- Each image has a label with the address of the repository (PI6).

## Impact

| Area      | Items                                                                        |
| --------- | ---------------------------------------------------------------------------- |
| Endpoints | No change                                                                    |
| Files     | `.github/workflows/ci.yml`, `apps/back/Dockerfile`, `apps/front/Dockerfile`  |
| Tests     | NEW `scripts/ci-config.test.mjs`, `scripts/docker/smoke.test.mjs`            |
| Docs      | `docs/deployment.md` §3, `openspec/project.md` §8 (CI), `README.md` "Docker" |
| CI        | NEW job `images` with the permission `packages: write`                       |
| Database  | No change                                                                    |
| Front app | No change on the screen                                                      |

## Validation

- [x] 1. Requirements and scenarios — `container-images`: 3 ADDED requirements with 6 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `ci.yml` with the jobs `checks`, `journey`, `docker` and `secrets` exists. `pnpm docker:build` comes from change `261226-1420`. The job `images` and `ci-config.test.mjs` are marked NEW.
- [x] 3. No conflict — "Back image", "Front image" and "Stop of a container" do not change. Change `261226-1420` also changes the job `docker`, and this change comes after it.
- [x] 4. Decisions — PI1–PI4: "Published images". PI5: "CI runs of main". PI6: "Source of an image".
- [x] 5. Tests — `node:test` checks all scenarios. The scenario of the label needs Docker: `pnpm test:docker` runs it.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. The new term "Published image" is in the glossary.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261226-1421` is the only folder with this ID.
- [x] 10. Diagrams — no diagram.
- [x] 11. Security scenarios — no endpoint. The scenario of the permissions has the rule ID SEC-06.8.
- [x] 12. Helpers — no helper fits.
