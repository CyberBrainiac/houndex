# Tasks — 261223-1522 Frankfurter as the backup currency source

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] Before the tests, send one request to the URL of CF1 and compare the fields, the direction and the dates with CF2. The rates must agree with the rates of `bank.gov.ua` for the same date, with a difference of 1 % at most. When they do not agree, stop and correct the change first. The host must be open in the network of the computer. Result (2026-12-23, from the developer PC): status 200, `EUR` 0.93433 and `UAH` 45.1318 for 1 USD, both with the date 2026-12-23. The bank gives 45.1318 UAH for 1 USD and 48.3037 UAH for 1 EUR on this date, so the rates agree. `EUR` comes before `UAH`: the code finds a rate by `quote`.
- [x] NEW `apps/back/src/currency-rate/sources/frankfurter.source.spec.ts` — "Rates of Frankfurter".
- [x] `apps/back/src/common/config/env.spec.ts` — "Currency rate sources variable".

Run `pnpm --filter back test frankfurter env`. Expected failure: `frankfurter.source.ts` does not exist, and the default has only `nbu`.

## 2. Code (step 5)

- [x] `apps/back/src/common/outbound/allowed-hosts.ts` — `api.frankfurter.dev` (CF3, SEC-08.1).
- [x] NEW `apps/back/src/currency-rate/sources/frankfurter.source.ts` — the URL, the schema and `FrankfurterSource` (CF1, CF2, SEC-08.5).
- [x] `currency-source-ids.ts` and `currency-rate.module.ts` — add the source.
- [x] `apps/back/src/common/config/env.ts` and `apps/back/.env.example` — the new default (CF4).
- [x] `openspec/project.md` (§3 and "Environment variables") and `docs/scraper-architecture.md` §5.3 — the second source and the default.
- [x] Run the reader one time with `CURRENCY_RATE_SOURCES=frankfurter` and the real API. Write the two rates in the results.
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

The built worker ran with `CURRENCY_RATE_SOURCES=frankfurter,nbu` in the container, where the host of Frankfurter is not open. The log has the warning of `frankfurter`, and the bank gave the rates in the same run: `source` is `nbu`.

The real requests ran on 2026-12-23 from the developer PC with the compiled sources. Frankfurter gave 0.0221573 for `UAH` and 1.0702857 for `EUR` with the date 2026-12-23. The bank gave 0.0222296 and 1.0681626 with the date 2026-12-24. The difference is 0.3 %, because the bank publishes the rates of the next day in the afternoon.
