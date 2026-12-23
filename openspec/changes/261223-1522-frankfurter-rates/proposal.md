# 261223-1522 — Frankfurter as the backup currency source

Status: Implemented
Type: Feature
Depends on: 261223-1521 (`CurrencyRateSource`, `CurrencyRateReader`, `CURRENCY_RATE_SOURCES`)
Decisions: CF1–CF4 (`design.md` §1)

## Description

The worker can read the currency rates from the open API Frankfurter. It is the backup of the National Bank of Ukraine: when the API of the bank fails, the salary filter still gets new rates. Frankfurter gives the official rates of the same bank, so the salaries in USD stay almost the same after a switch.
Today a failure of the bank API leaves the old rates in the database.

## What changes

- NEW currency source `frankfurter` (CF1, CF2).
- NEW host `api.frankfurter.dev` in `ALLOWED_HOSTS` (CF3).
- The default of `CURRENCY_RATE_SOURCES` becomes `nbu,frankfurter` (CF4).

## Impact

| Area      | Items                                                                                                                                                                                                                                                                                          |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                                                                                                                                                                                                      |
| Files     | NEW `apps/back/src/currency-rate/sources/frankfurter.source.ts`, `apps/back/src/currency-rate/currency-source-ids.ts`, `apps/back/src/currency-rate/currency-rate.module.ts`, `apps/back/src/common/outbound/allowed-hosts.ts`, `apps/back/src/common/config/env.ts`, `apps/back/.env.example` |
| Tests     | NEW `apps/back/src/currency-rate/sources/frankfurter.source.spec.ts`, `apps/back/src/common/config/env.spec.ts`                                                                                                                                                                                |
| Docs      | `openspec/project.md` §3 and "Environment variables", `docs/scraper-architecture.md` §5.3                                                                                                                                                                                                      |
| Database  | No change                                                                                                                                                                                                                                                                                      |
| Front app | No change                                                                                                                                                                                                                                                                                      |

## Validation

- [x] 1. Requirements and scenarios — capability `currency-rate`: 1 ADDED requirement, 4 scenarios. Capability `back-config`: 1 MODIFIED requirement, 5 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — the contract, the ID list and the variable come from change `261223-1521`. The source class is marked NEW. The URL and the fields come from the OpenAPI file of Frankfurter. The first code task checks them with a real request.
- [x] 3. No conflict — "Currency rate sources variable" comes from change `261223-1521`, which comes before this change.
- [x] 4. Decisions — CF1, CF2: "Rates of Frankfurter". CF3: tasks and "Currency source check" of change `261223-1521`. CF4: "Currency rate sources variable".
- [x] 5. Tests — unit tests with a fake transport. No `(journey)` mark.
- [x] 6. Migration — none.
- [x] 7. Writing rules — no banned word, active voice, present tense. No new glossary term.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261223-1522` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — no endpoint. "Wrong Frankfurter response is refused" checks the outside data (SEC-08.5).
- [x] 12. Helpers — no listed helper fits. No new helper.
