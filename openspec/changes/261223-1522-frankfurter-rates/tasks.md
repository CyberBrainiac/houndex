# Tasks — 261223-1522 Frankfurter as the backup currency source

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] Before the tests, send one request to the URL of CF1 and compare the fields, the direction and the dates with CF2. The rates must agree with the rates of `bank.gov.ua` for the same date, with a difference of 1 % at most. When they do not agree, stop and correct the change first. The host must be open in the network of the computer.
- [ ] NEW `apps/back/src/currency-rate/sources/frankfurter.source.spec.ts` — "Rates of Frankfurter".
- [ ] `apps/back/src/common/config/env.spec.ts` — "Currency rate sources variable".

Run `pnpm --filter back test frankfurter env`. Expected failure: `frankfurter.source.ts` does not exist, and the default has only `nbu`.

## 2. Code (step 5)

- [ ] `apps/back/src/common/outbound/allowed-hosts.ts` — `api.frankfurter.dev` (CF3, SEC-08.1).
- [ ] NEW `apps/back/src/currency-rate/sources/frankfurter.source.ts` — the URL, the schema and `FrankfurterSource` (CF1, CF2, SEC-08.5).
- [ ] `currency-source-ids.ts` and `currency-rate.module.ts` — add the source.
- [ ] `apps/back/src/common/config/env.ts` and `apps/back/.env.example` — the new default (CF4).
- [ ] `openspec/project.md` (§3 and "Environment variables") and `docs/scraper-architecture.md` §5.3 — the second source and the default.
- [ ] Run the reader one time with `CURRENCY_RATE_SOURCES=frankfurter` and the real API. Write the two rates in the results.
- [ ] At the archive (README §9): merge the deltas.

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
