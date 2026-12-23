# Tasks — 261223-1521 Currency sources with a backup

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/src/currency-rate/currency-rate-reader.spec.ts` — "Rates from the first good source", "Currency source check".
- [x] Move `apps/back/src/currency-rate/nbu-rates.spec.ts` to `sources/nbu.source.spec.ts` — "Rates of the bank" with no change of the tests.
- [x] `apps/back/src/common/config/env.spec.ts` — "Currency rate sources variable".
- [x] `apps/back/test/currency-rate.db-spec.ts` — "Daily rates". Make the job with a reader. Set only `Date` with the fake timers of Vitest: the rate check reads the time.

Run `pnpm --filter back test currency-rate nbu env` and `pnpm --filter back test:db currency-rate`. Expected failure: `currency-rate-reader.ts` and `sources/nbu.source.ts` do not exist, and `parseEnv()` gives no `CURRENCY_RATE_SOURCES`.

## 2. Code (step 5)

- [x] `apps/back/prisma/schema.prisma` — `source String? @db.VarChar(20)` in `CurrencyRate` (CA7).
- [x] Run `pnpm --filter back db:migrate --name currency_rate_source`. Write `down.sql` and check it on the test database.
- [x] NEW `apps/back/src/currency-rate/currency-rate-source.ts` — `CurrencyRateSource` and `UsdRates` (CA1).
- [x] NEW `apps/back/src/currency-rate/currency-source-ids.ts` — `CURRENCY_SOURCE_IDS` with `nbu` (CA2).
- [x] `apps/back/src/common/config/env.ts` — `CURRENCY_RATE_SOURCES` (CA2, SEC-07.3). Use one list check for this variable and `SCRAPER_SITES`.
- [x] `apps/back/.env.example` and `passThroughEnv` of `turbo.json` — the new variable.
- [x] NEW `apps/back/src/common/outbound/is-allowed-host.ts` — `isAllowedHost(host)`. Use it in `adapter-registry.ts` in place of the same code (CA5).
- [x] NEW `apps/back/src/currency-rate/currency-rate-reader.ts` — `CurrencyRateReader`, `CURRENCY_SOURCES`, `CURRENCY_SOURCE_ORDER` (CA3–CA5, CA8).
- [x] Move `nbu-rates.ts` to `sources/nbu.source.ts` and add `NbuSource` (CA6).
- [x] `currency-rate.job.ts` and `currency-rate.module.ts` — the reader in place of `FETCH_JSON`, and the column `source` (CA6, CA7). Update the comment of `worker.module.ts`.
- [x] `openspec/project.md` — the row of the folder (§3), a row "Currency source" after "Site adapter" (§4), and the row of the variable ("Environment variables").
- [x] `openspec/README.md` §10 — the terms "Currency source", "Main source" and "Backup source" with `(NEW in change 261223-1521)`. Change "Currency rate": the worker computes it from the rates of a currency source.
- [x] `docs/scraper-architecture.md` §5.3 (row "Currency rates"), `docs/user-data-architecture.md` (the column) and `docs/general-utility.md` (the row of `isAllowedHost()`).
- [x] At the archive (README §9): merge the deltas. Change the purpose of `openspec/specs/currency-rate/spec.md`: the worker reads the rates from a currency source.

## 3. Checks

```bash
pnpm --filter back test
```

```bash
pnpm --filter back test:db
```

```bash
pnpm helpers:check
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

The migration `20261223133224_currency_rate_source` was applied, rolled back with `down.sql` and applied again on the test database. `prisma migrate diff` then shows no difference from `schema.prisma`.
