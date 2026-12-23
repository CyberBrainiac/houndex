# Tasks — 261223-0915 Currency rates for the salary filter

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/src/currency-rate/nbu-rates.spec.ts` — "Rates of the bank".
- [x] NEW `apps/back/test/currency-rate.db-spec.ts` — "Daily rates", "Monthly salary in USD".

Run `pnpm --filter back test nbu-rates` and `pnpm --filter back test:db currency-rate`. Expected failure: `nbu-rates.ts` does not exist.

## 2. Code (step 5)

- [ ] Send one request to the URL of CR3 and compare the fields with the design. The host must be open in the network of the computer.
- [ ] `apps/back/prisma/schema.prisma` — model `CurrencyRate` (`design.md` §2) (CR1).
- [ ] Run `pnpm --filter back db:migrate --name currency_rate`. Add the row `USD` by hand (CR2). Write `down.sql` (rule DB8 of change `261217-1318`) and check it on the test database.
- [ ] `apps/back/src/common/outbound/allowed-hosts.ts` — `bank.gov.ua` (CR4, SEC-08.1).
- [ ] NEW `apps/back/src/currency-rate/nbu-rates.ts` — the schema and `toUsdRates()` (CR3, SEC-08.5).
- [ ] NEW `apps/back/src/currency-rate/currency-rate.job.ts`, `currency-rate.module.ts`. Add the job to `workerHandlers()` and the module to `handlerModules` in `worker.module.ts` (CR4).
- [ ] NEW `apps/back/src/vacancy/salary-usd.ts` — `monthlySalaryUsdSql()` (CR5).
- [ ] `docs/scraper-architecture.md` §5.3 — the row of the job. `openspec/project.md` §3 — the row of the folder.
- [ ] `openspec/README.md` §10 — the term "Currency rate" with `(NEW in change 261223-0915)`.
- [ ] `docs/user-data-architecture.md` — set the status of the table to "built".
- [ ] At the archive (README §9): make `openspec/specs/currency-rate/spec.md`.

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
