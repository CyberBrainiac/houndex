# Delta for currency-rate

Shared data of the examples:

- `now` is 2026-12-23T12:00:00Z. The order of the sources is `['nbu', 'frankfurter']`.
- `fresh` is the 3 rates, where `UAH` and `EUR` have the source `nbu` and the `updated_at` 2026-12-23T07:00:00Z.

## ADDED Requirements

### Requirement: Rates at the worker start

`CurrencyRateJob.needsRunAtStart()` SHALL give `true` when the row of UAH or EUR is missing or has an `updated_at` older than 24 hours. It SHALL also give `true` when the source of one of these rows is not the main source. Else it SHALL give `false`. It SHALL NOT check the row of USD.

#### Scenario: Fresh rates need no run

- **GIVEN** `currency_rate` has `fresh`
- **WHEN** `needsRunAtStart()` runs
- **THEN** the result is `false`

#### Scenario: Missing rate needs a run

- **GIVEN** `currency_rate` has `fresh` with no row `EUR`
- **WHEN** `needsRunAtStart()` runs
- **THEN** the result is `true`

#### Scenario: New main source needs a run

- **GIVEN** `currency_rate` has `fresh`, and the order is `['frankfurter', 'nbu']`
- **WHEN** `needsRunAtStart()` runs
- **THEN** the result is `true`

#### Scenario: Rate with no source needs a run

- **GIVEN** `currency_rate` has `fresh`, and `UAH` has no source
- **WHEN** `needsRunAtStart()` runs
- **THEN** the result is `true`

#### Scenario: Old rate needs a run

- **GIVEN** `currency_rate` has `fresh`, and `UAH` has the `updated_at` 2026-12-22T11:59:00Z
- **WHEN** `needsRunAtStart()` runs
- **THEN** the result is `true`
