# Tasks — 261226-1421 Published images of each commit of main

## 1. Unit tests (step 4)

Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `scripts/ci-config.test.mjs` — requirements "Published images" and "CI runs of main". The test reads `ci.yml` as text and finds the block of a job by its indent, as `repo-config.test.mjs` does for other files.
- [x] `scripts/docker/smoke.test.mjs` — requirement "Source of an image".

Run `pnpm test:scripts` and `pnpm test:docker`. Expected failures: the job `images` and the label do not exist.

## 2. Code (step 5)

- [x] `.github/workflows/ci.yml` — NEW job `images`, the condition of the job `docker`, and `cancel-in-progress` (PI1–PI5).
- [x] `apps/back/Dockerfile`, `apps/front/Dockerfile` — the label (PI6).
- [x] `docs/deployment.md` §3, `openspec/project.md` §8 (the paragraph "CI") and `README.md` "Docker".
- [x] Run the review checklist of `docs/security.md` §13 (SEC-00.4).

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

After the merge into `main`: the job `images` passes, and the profile page of the developer shows three packages.

## 4. Results

Before the code, the 6 scenarios failed for the expected reason. After the code, on 2026-12-27: script tests 65 passed, Docker tests 16 passed.

On 2026-12-28, after the first merge into `main`, the job `images` pushed the three images. The registry refused the first push of each new package with `denied` and accepted the next one, so the job ran 4 times. The packages are public with no manual step.
