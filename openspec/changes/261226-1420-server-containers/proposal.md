# 261226-1420 — Containers of the server

Status: Implemented
Type: Feature
Depends on: 261226-1419 (`API_INTERNAL_URL`)
Decisions: SC1–SC12 (`design.md` §1)

## Description

One compose file starts Houndex on the server: the front app, the back app, the worker, Caddy and the Cloudflare tunnel. Both apps have one address: `https://houndex.online`, with the API at `/backend`.
Today each app has only a container image, and nothing connects the images to each other or to the domain.

## What changes

- NEW `deploy/compose.yaml` with the containers, their limits and their settings (SC1–SC8).
- NEW `deploy/caddy/Caddyfile` with the paths of the site and the client IP address (SC9–SC11).
- `pnpm docker:build` builds the three images, and `pnpm test:docker` starts the containers and checks them (SC12).
- `pnpm security:check` checks the compose file: no open port, no extra rights, a digest for each outside image.
- Dependabot updates the images of the compose file.

## Impact

| Area      | Items                                                                                                                                                                                                                                                  |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Endpoints | No new endpoint. On the server, Caddy serves the endpoints of the back app under `/backend`                                                                                                                                                            |
| Files     | NEW `deploy/compose.yaml`, NEW `deploy/caddy/Caddyfile`, NEW `scripts/docker/build.mjs`, `scripts/security-check.mjs`, `.github/dependabot.yml`, `.github/workflows/ci.yml` (job `docker`), `package.json` (script `docker:build`), `docs/security.md` |
| Tests     | NEW `scripts/docker/stack.test.mjs`, NEW `scripts/docker/stack.compose.yaml`, `scripts/security-check.test.mjs`                                                                                                                                        |
| Docs      | `docs/deployment.md` §2 and §5, `docs/server-setup.md` §4 and §5, `docs/security.md` §5, §6, §11 and §0.7, `openspec/project.md` §3 and §8, `README.md` "Docker"                                                                                       |
| Database  | No change                                                                                                                                                                                                                                              |
| Front app | No change on the screen                                                                                                                                                                                                                                |

## Validation

- [x] 1. Requirements and scenarios — `server-containers` (NEW): 5 ADDED requirements with 9 scenarios. `security-checks`: 1 ADDED requirement with 6 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — the Dockerfiles with the target `migrate`, `scripts/docker/smoke.test.mjs`, `runChecks()`, `dist/worker.js` and `POST /api/csp-report` exist. All other names are marked NEW or come from change `261226-1419`.
- [x] 3. No conflict — change `261226-1418` adds another requirement to `security-checks`. "Dependency update config" and "Container image checks" do not change.
- [x] 4. Decisions — SC1, SC2, SC5: "Compose file checks". SC3, SC4: "Worker container" and the tasks. SC6–SC8: tasks. SC9: "Paths of the site". SC10: "Client IP address behind the tunnel". SC11: "Request during a restart". SC12: "Settings of the containers" and the CI task.
- [x] 5. Tests — `node:test` checks all scenarios. The scenarios of `server-containers` need Docker: the CI job `docker` runs them.
- [x] 6. Migration — none (no database change).
- [x] 7. Writing rules — no banned word, active voice, present tense. The new term "Server containers" is in the glossary.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261226-1420` is the only folder with this ID.
- [x] 10. Diagrams — one `flowchart LR` in `design.md` §2 follows `diagrams.md`.
- [x] 11. Security scenarios — no new endpoint. The scenarios have the rule IDs SEC-05.12 (NEW), SEC-06.14, SEC-06.15 and SEC-09.8.
- [x] 12. Helpers — no helper fits.
