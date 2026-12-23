# Tasks — 261223-1523 Currency rates at the worker start

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/back/src/common/queue/queue.service.spec.ts` — "Run at the worker start".
- [x] `apps/back/test/currency-rate.db-spec.ts` — "Rates at the worker start". Set `updatedAt` in the data: Prisma then does not write the current time.
- [x] `apps/back/src/worker-bootstrap.spec.ts` — a spy makes `CurrencyRateJob.prototype.needsRunAtStart()` give `false`, because this unit test has no database.
- [x] Each database test that starts the full `WorkerModule` (change `261223-1518`) — the same spy. The test of that change does not exist yet: it adds the spy itself. `test/job-worker.db-spec.ts` has only its own test handlers. A test in CI must not send a request to a currency source.

Run `pnpm --filter back test queue.service` and `pnpm --filter back test:db currency-rate`. Expected failure: the queue sends no job at the start, and `needsRunAtStart()` does not exist.

## 2. Code (step 5)

- [x] `apps/back/src/common/queue/job-handler.ts` — `needsRunAtStart?()` (CW1).
- [x] `apps/back/src/common/queue/queue.service.ts` — the check after `setSchedules()` (CW1, CW2, CW4).
- [x] `apps/back/src/currency-rate/currency-rate.job.ts` — `needsRunAtStart()` (CW3). `currency-rate.module.ts` exports `CURRENCY_SOURCE_ORDER`.
- [x] Start the built worker on an empty test database: the log shows the saved rates. Start it again: it sends no request. Change the first source and start it again: `source` has the new ID.
- [x] `openspec/project.md` — the row "Job handler" (§4), and the row of `CURRENCY_RATE_SOURCES`: a restart of the worker applies the new value at once.
- [x] `docs/scraper-architecture.md` §5.3 — the row "Currency rates": 09:00 and the worker start.
- [x] At the archive (README §9): merge the deltas.

## 3. Checks

```bash
pnpm --filter back test
```

```bash
pnpm --filter back test:db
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

## 4. Results

Before the code, the tests failed as expected (group 1).

Run on 2026-12-23 in the cloud container (Node.js 26.14.0, pnpm 12.29.0, PostgreSQL 18 with the built-in locale `C.UTF-8`), with the changes `261223-1521` to `261223-1523` together:

| Command                           | Result                                                       |
| --------------------------------- | ------------------------------------------------------------ |
| `pnpm --filter @repo/shared test` | 9 files, 53 tests pass                                       |
| `pnpm --filter back test`         | 45 files, 331 tests pass                                     |
| `pnpm --filter back test:e2e`     | 11 files, 58 tests pass                                      |
| `pnpm --filter back test:db`      | 20 files, 194 tests pass                                     |
| `pnpm test:scripts`               | 47 tests pass                                                |
| `pnpm helpers:check`              | 0 errors                                                     |
| `pnpm lint`                       | 0 errors, 0 warnings                                         |
| `pnpm build`                      | 3 tasks pass                                                 |
| `pnpm security:check`             | 0 errors, 16 review hits: the same hits as before the change |

The built worker ran on an empty database: it read the real rates of the bank about 1 second after the start. The second start sent no request. The start with `frankfurter` as the first source read the rates again.
