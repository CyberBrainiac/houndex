# 261223-1521 — Currency sources with a backup

Status: Implemented
Type: Feature
Depends on: none
Decisions: CA1–CA8 (`design.md` §1)

## Description

The developer selects the API of the currency rates with one env variable. The variable is an ordered list: the first currency source is the main source, and the next ones are backups. When the main source fails, the worker reads the rates from the next source in the same run.
Today the rate job knows only the National Bank of Ukraine, so another API needs a change of the job.

## What changes

- NEW contract `CurrencyRateSource`: each API is one class that gives its rates in one common form (CA1).
- NEW env variable `CURRENCY_RATE_SOURCES` with the order of the sources. The default is `nbu` (CA2).
- NEW `CurrencyRateReader`: it reads the sources in order, checks the rates and uses the next source after an error (CA3–CA5).
- The code of the National Bank of Ukraine becomes the source `nbu`. The job knows only the reader (CA6).
- NEW column `currency_rate.source`: the source that gave the rate (CA7).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Files     | NEW in `apps/back/src/currency-rate/`: `currency-rate-source.ts`, `currency-source-ids.ts`, `currency-rate-reader.ts`, `sources/nbu.source.ts` (from `nbu-rates.ts`). NEW `apps/back/src/common/outbound/is-allowed-host.ts`. Changed: `currency-rate.job.ts`, `currency-rate.module.ts`, `apps/back/src/common/config/env.ts`, `apps/back/src/scrape/engine/adapter-registry.ts`, `apps/back/prisma/schema.prisma`, `apps/back/.env.example`, `turbo.json` |
| Tests     | NEW `currency-rate-reader.spec.ts`, `sources/nbu.source.spec.ts` (from `nbu-rates.spec.ts`), `apps/back/src/common/config/env.spec.ts`, `apps/back/test/currency-rate.db-spec.ts`                                                                                                                                                                                                                                                                           |
| Docs      | `openspec/project.md` §3, §4 and "Environment variables", `openspec/README.md` §10, `docs/scraper-architecture.md` §5.3, `docs/user-data-architecture.md`, `docs/general-utility.md`                                                                                                                                                                                                                                                                        |
| Database  | NEW column `currency_rate.source`                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Front app | No change                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

## Validation

- [x] 1. Requirements and scenarios — capability `currency-rate`: 2 ADDED requirements and 1 MODIFIED requirement, 13 scenarios. Capability `back-config`: 1 ADDED requirement, 4 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `UsdRates`, `toUsdRates()`, `CurrencyRateJob`, `CurrencyRateModule`, `ALLOWED_HOSTS`, `AdapterRegistry`, `parseEnv()` exist. The contract, the reader, the source class, the variable and the column are marked NEW.
- [x] 3. No conflict — no other open change modifies "Daily rates". The change `261223-1522` modifies "Currency rate sources variable" after this change.
- [x] 4. Decisions — CA1, CA6: "Daily rates" and tasks. CA2: "Currency rate sources variable". CA3, CA4: "Rates from the first good source". CA5: "Currency source check". CA7: "Daily rates". CA8: tasks.
- [x] 5. Tests — unit tests with fake sources, and database tests with a fake transport. No `(journey)` mark.
- [x] 6. Migration — one migration with `migration.sql` and `down.sql`.
- [x] 7. Writing rules — no banned word, active voice, present tense. The new terms are in the glossary task.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261223-1521` is the only folder with this ID.
- [x] 10. Diagrams — one flowchart in `design.md` §3. It follows `diagrams.md`.
- [x] 11. Security scenarios — no endpoint. The scenarios of the rate check cover outside data (SEC-08.5), "Host outside the allowlist stops the start" covers SEC-08.1, and the env scenarios cover SEC-07.3.
- [x] 12. Helpers — no listed helper fits. NEW `isAllowedHost()` has a task for its row.
