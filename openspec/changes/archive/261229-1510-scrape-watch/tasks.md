# Tasks — 261229-1510 Check of the scraper from outside the server

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/src/scrape/scrape-cycle.spec.ts` — "Last due cycle".
- [x] NEW `apps/back/test/scrape-health.db-spec.ts` — "Health of the scheduled cycle".
- [x] `scripts/ci-config.test.mjs` — "Scheduled check of the scraper".

Run `pnpm --filter back test scrape-cycle`, `pnpm --filter back test:db scrape-health` and `pnpm test:scripts`. Expected failure: `lastDueSlot()`, the route and the workflow do not exist.

## 2. Code (step 5)

- [x] `apps/back/src/scrape/scrape-queues.ts` — `CYCLE_HOURS` (SW4). `apps/back/src/scrape/scrape-cycle.ts` — `lastDueSlot()` (SW2).
- [x] NEW `apps/back/src/scrape/status/cycle-state.ts` — `endedSites()` from `ScrapeStatusService` (SW3).
- [x] NEW `apps/back/src/scrape/status/scrape-health.service.ts` and NEW `scrape-health.controller.ts`. Add them to `scrape-status.module.ts` (SW1).
- [x] NEW `.github/workflows/scrape-watch.yml` (SW5, SW6).
- [x] `docs/scraper-architecture.md` — the endpoint (§5.4), and the row `cycle.missed` with the workflow (§9). Remove the row `process.crash`: the check finds a worker that does not come back.
- [x] `docs/deployment.md` §4 — what the email of GitHub means and how to turn the workflow on again. §7 — the row "The check of the scraper failed".
- [x] `docs/security.md` — the public route in the row of this change.
- [x] `openspec/project.md` §3 and §8 — the endpoint and the workflow.
- [x] `openspec/README.md` §10 — the term "Due cycle": the latest scheduled cycle with a deadline in the past. Write `(NEW in change 261229-1510)`.
- [x] At the archive (README §9): make `openspec/specs/scrape-watch/spec.md`. Purpose: an outside service asks after each scheduled cycle if it finished, and it tells the developer when it did not.

## 3. Checks

```bash
pnpm --filter back test
```

```bash
pnpm --filter back test:db
```

```bash
pnpm test:scripts
```

```bash
pnpm lint
```

```bash
pnpm build
```

```bash
pnpm security:check
```

After the merge into `main`, start the workflow by hand one time. It must pass. Then look at the first scheduled run.

## 4. Results

Before the code, 3 unit tests, 5 database tests and `ci-config.test.mjs` failed for the expected reason: the function, the route and the workflow did not exist. After the code, they pass. The start by hand and the first scheduled run after the merge into `main` are open.

Run on 2026-12-29 in the cloud container (Node.js 26.15.1, pnpm 12.29.0, PostgreSQL 18), with all 6 changes `261229-1506` to `261229-1511`: 401 unit tests, 277 database tests and 59 e2e tests of the back app, 329 tests of the front app and 95 tests of `scripts/` pass. `pnpm lint`, `pnpm build` and `pnpm security:check` give 0 errors.
