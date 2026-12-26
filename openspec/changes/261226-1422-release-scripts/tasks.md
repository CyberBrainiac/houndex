# Tasks — 261226-1422 Release scripts of the server

## 1. Unit tests (step 4)

Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] NEW `scripts/release.test.mjs` — all requirements except "Restore of a database copy". It makes a Git repository in a temporary folder, and puts test programs `docker` and `pg_dump` first in `PATH`. They write each call to a file. `HOUNDEX_ROOT` replaces `/srv/houndex`, and `HOUNDEX_ETC` and `HOUNDEX_HOME` replace `/etc` and `/home/deploy` in `setup.sh`. The tests skip on Windows.
- [ ] NEW `scripts/docker/restore.test.mjs` — requirement "Restore of a database copy" with a `postgres:18` container. It runs `restore.sh` in the container with a test program `docker`.

Run `pnpm test:scripts` and `pnpm test:docker`. Expected failure: the scripts do not exist.

## 2. Code (step 5)

- [ ] NEW `deploy/gate.sh` (RS1–RS4, `design.md` §2 and §3).
- [ ] NEW `deploy/release.sh` (RS5–RS7).
- [ ] NEW `deploy/restore.sh` (RS8).
- [ ] NEW `deploy/setup.sh` (RS9). The journald values are in `docs/scraper-architecture.md` §5.5.
- [ ] NEW `deploy/compose.sh` (RS10).
- [ ] Set the executable bit in Git: `git update-index --chmod=+x deploy/*.sh`.
- [ ] `docs/security.md` — NEW rule SEC-05.13 in §5: the deploy key starts only `gate.sh`, and only for a commit of `main`. Its row in §0.7.
- [ ] `openspec/README.md` §8 item 6 and `openspec/project.md` §6 — a migration works with the version before it (RS4).
- [ ] `docs/deployment.md` — compare §3, §4, §6 and §7 with the scripts. `docs/server-setup.md` §3 and §7 — the new key and the closed open items.
- [ ] Run the review checklist of `docs/security.md` §13 (SEC-00.4).

## 3. Checks

```bash
bash -n deploy/gate.sh deploy/release.sh deploy/restore.sh deploy/setup.sh deploy/compose.sh
```

```bash
pnpm test:scripts
```

```bash
pnpm test:docker
```

```bash
pnpm security:check
```
