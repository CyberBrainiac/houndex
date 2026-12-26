# Tasks — 261226-1420 Containers of the server

## 1. Unit tests (step 4)

Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] `scripts/security-check.test.mjs` — requirement "Compose file checks".
- [ ] NEW `scripts/docker/stack.compose.yaml` — the service `db` (`postgres:18` with the digest of `ci.yml`), the test secrets, and the port `127.0.0.1::80` of `caddy`.
- [ ] NEW `scripts/docker/stack.test.mjs` — the requirements of `server-containers`. It makes a temporary folder for the secrets, runs `migrate`, starts `back`, `worker`, `front` and `caddy`, and deletes all at the end. It skips each test when `docker` is not installed.

Run `pnpm test:scripts` and `pnpm test:docker`. Expected failures: the checks do not exist, and `deploy/compose.yaml` does not exist.

## 2. Code (step 5)

- [ ] NEW `deploy/compose.yaml` (SC1–SC8, `design.md` §3).
- [ ] NEW `deploy/caddy/Caddyfile` (SC9–SC11, `design.md` §4).
- [ ] NEW `scripts/docker/build.mjs` and the script `docker:build` in `package.json` (SC12).
- [ ] `.github/workflows/ci.yml` — the job `docker` runs `pnpm docker:build` in place of the two `docker build` lines.
- [ ] `scripts/security-check.mjs` — the checks of "Compose file checks".
- [ ] `.github/dependabot.yml` — entry `docker-compose` with the directory `/deploy`, the weekly schedule and `target-branch: development` (SC5).
- [ ] `docs/security.md` — NEW rule SEC-05.12 in §5, and the new text of SEC-06.14 and SEC-06.15 in §6. Add the rows of §11 and §0.7.
- [ ] `docs/server-setup.md` §4 and §5 — the compose file is the example. `docs/deployment.md` — compare §2 and §5 with the files.
- [ ] `openspec/project.md` — §3 rows of `deploy/` and `scripts/docker/`, §8 `pnpm docker:build`. `README.md` "Docker" — the new command.
- [ ] Measure the memory of the containers on the server after the first release. Change the limits of SC8 when a container uses more than 70% of its limit.
- [ ] Run the review checklist of `docs/security.md` §13 (SEC-00.4).

## 3. Checks

```bash
pnpm test:scripts
```

```bash
pnpm security:check
```

```bash
pnpm docker:build
```

```bash
pnpm test:docker
```
