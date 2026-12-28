# Tasks — 261226-1422 Release scripts of the server

## 1. Unit tests (step 4)

Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `scripts/release.test.mjs` — all requirements except "Restore of a database copy". It makes a Git repository in a temporary folder, and puts test programs `docker` and `pg_dump` first in `PATH`. They write each call to a file. `HOUNDEX_ROOT` replaces `/srv/houndex`, and `HOUNDEX_ETC` and `HOUNDEX_HOME` replace `/etc` and `/home/deploy` in `setup.sh`. The tests skip on Windows.
- [x] NEW `scripts/docker/restore.test.mjs` — requirement "Restore of a database copy" with a `postgres:18` container. It runs `restore.sh` in the container with a test program `docker`.

Run `pnpm test:scripts` and `pnpm test:docker`. Expected failure: the scripts do not exist.

## 2. Code (step 5)

- [x] NEW `deploy/gate.sh` (RS1–RS4, `design.md` §2 and §3).
- [x] NEW `deploy/release.sh` (RS5–RS7).
- [x] NEW `deploy/restore.sh` (RS8).
- [x] NEW `deploy/setup.sh` (RS9). The journald values are in `docs/scraper-architecture.md` §5.5.
- [x] NEW `deploy/compose.sh` (RS10) and `deploy/lib.sh` (RS11).
- [x] Set the executable bit in Git: `git update-index --chmod=+x deploy/*.sh`.
- [x] `docs/security.md` — NEW rule SEC-05.13 in §5: the deploy key starts only `gate.sh`, and only for a commit of `main`. Its row in §0.7.
- [x] `openspec/README.md` §8 item 6 and `openspec/project.md` §6 — a migration works with the version before it (RS4).
- [x] `docs/deployment.md` — compare §3, §4, §6 and §7 with the scripts. `docs/server-setup.md` §3 and §7 — the new key and the closed open items.
- [x] Run the review checklist of `docs/security.md` §13 (SEC-00.4).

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

## 4. Results

Before the code, 13 of the 17 scenarios of `release.test.mjs` failed for the expected reason. The other 4 expect an error, and a missing script also gives one, so they also check the calls or the message now. After the code, on 2026-12-27: `release.test.mjs` 18 passed, `restore.test.mjs` 2 passed, ShellCheck found nothing.

A try with a real SSH server, a registry and real containers, on 2026-12-27:

- The deploy key gets the exit code 2 for `id` and for a shell. A wrong host key stops the connection.
- During a release with a worker that needs 12 s to stop, 140 of 140 requests got `200`, the slowest in 0.8 s.
- After a release with a back app that does not start, the previous version ran again.
- The restore brought back the old data, also with the real tables of pg-boss.

Open: the first run of `setup.sh` on the real server (journald, PostgreSQL outside the containers).
