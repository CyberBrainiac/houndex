# Tasks — 261226-1423 Release from GitHub

## 1. Unit tests (step 4)

Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `scripts/ci-config.test.mjs` — requirements "Release after a merge", "Release by hand" and "Safe connection to the server". For the scenario of the wrong commit, the test takes the script of the first step from `deploy.yml` and runs it with `bash`. This test skips on Windows.

Run `pnpm test:scripts`. Expected failures: `deploy.yml` and the job `deploy` do not exist.

## 2. Code (step 5)

- [x] NEW `.github/workflows/deploy.yml` (DW1–DW5).
- [x] `.github/workflows/ci.yml` — NEW job `deploy` (DW6, DW7).
- [x] `docs/deployment.md` — the status line and a check of §3, §4 and §6 against the workflows.
- [x] `docs/security.md` §6 — SEC-06.9: `main` has a branch rule. `docs/server-setup.md` §7 — delete the closed items. `README.md` — a merge into `main` is a release. `openspec/project.md` §8 — the paragraph "CI".
- [x] Run the review checklist of `docs/security.md` §13 (SEC-00.4).

## 3. Checks

```bash
pnpm test:scripts
```

```bash
pnpm security:check
```

The developer does the first setup of `docs/deployment.md` §6. Then check these points on the real server:

- [x] A release by hand passes, and `https://houndex.online/backend/health` has the commit.
- [ ] A merge into `main` starts a release.
- [ ] A release of an older commit goes back to it.
- [ ] `ssh` with the deploy key and the command `id` gives the exit code 2.
- [ ] The rate limit counts the real address of a visitor: the back app sees different addresses for a phone network and a home network.

## 4. Results

Before the code, the 9 scenarios failed for the expected reason. After the code, on 2026-12-27: `ci-config.test.mjs` 14 passed, and `actionlint` found nothing. The steps of `deploy.yml` up to the public address ran against a test server.

On 2026-12-28, the first release by hand passed on the real server in less than 2 minutes: 16 migrations, all containers healthy, and the public address has the commit.

Open: the other points of group 3 on the real server.
