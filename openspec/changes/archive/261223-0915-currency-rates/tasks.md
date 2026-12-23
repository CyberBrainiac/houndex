# Tasks — 261223-0915 Currency rates for the salary filter

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/src/currency-rate/nbu-rates.spec.ts` — "Rates of the bank".
- [x] NEW `apps/back/test/currency-rate.db-spec.ts` — "Daily rates", "Monthly salary in USD".

Run `pnpm --filter back test nbu-rates` and `pnpm --filter back test:db currency-rate`. Expected failure: `nbu-rates.ts` does not exist.

## 2. Code (step 5)

- [x] Send one request to the URL of CR3 and compare the fields with the design. The host must be open in the network of the computer.
- [x] `apps/back/prisma/schema.prisma` — model `CurrencyRate` (`design.md` §2) (CR1).
- [x] Run `pnpm --filter back db:migrate --name currency_rate`. Add the row `USD` by hand (CR2). Write `down.sql` (rule DB8 of change `261217-1318`) and check it on the test database.
- [x] `apps/back/src/common/outbound/allowed-hosts.ts` — `bank.gov.ua` (CR4, SEC-08.1).
- [x] NEW `apps/back/src/currency-rate/nbu-rates.ts` — the schema and `toUsdRates()` (CR3, SEC-08.5).
- [x] NEW `apps/back/src/currency-rate/currency-rate.job.ts`, `currency-rate.module.ts`. Add the job to `workerHandlers()` and the module to `handlerModules` in `worker.module.ts` (CR4).
- [x] NEW `apps/back/src/vacancy/salary-usd.ts` — `monthlySalaryUsdSql()` (CR5).
- [x] `docs/scraper-architecture.md` §5.3 — the row of the job. `openspec/project.md` §3 — the row of the folder.
- [x] `openspec/README.md` §10 — the term "Currency rate" with `(NEW in change 261223-0915)`.
- [x] `docs/user-data-architecture.md` — set the status of the table to "built".
- [x] At the archive (README §9): make `openspec/specs/currency-rate/spec.md`.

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

Before the code, the tests failed as expected: `nbu-rates.js` and `currency-rate.job.js` did not exist.

Run on 2026-12-23 in the cloud container (Node.js 26.14.0, pnpm 12.29.0, PostgreSQL 18 with the built-in locale `C.UTF-8`):

| Command                           | Result                                                       |
| --------------------------------- | ------------------------------------------------------------ |
| `pnpm --filter @repo/shared test` | 9 files, 53 tests pass                                       |
| `pnpm --filter back test`         | 42 files, 306 tests pass                                     |
| `pnpm --filter back test:e2e`     | 11 files, 57 tests pass                                      |
| `pnpm --filter back test:db`      | 18 files, 148 tests pass                                     |
| `pnpm test:scripts`               | 47 tests pass                                                |
| `pnpm helpers:check`              | 0 errors                                                     |
| `pnpm lint`                       | 0 errors, 0 warnings                                         |
| `pnpm build`                      | 3 tasks pass                                                 |
| `pnpm security:check`             | 0 errors, 16 review hits: the same hits as before the change |

The migration `20261223113633_currency_rate` was applied, rolled back with `down.sql` and applied again on the test database. `prisma migrate diff` then shows no difference from `schema.prisma`.

The real request to `bank.gov.ua` was made on 2026-12-23 from the developer PC with `fetchJson()` of the build: status 200, 45 currencies, and the response passed `bankRatesSchema`. `toUsdRates()` gave 0.0221573 for `UAH` (45.1318 UAH for 1 USD) and 1.0702808 for `EUR` (48.3037 UAH for 1 EUR) with the date 2026-12-23.
