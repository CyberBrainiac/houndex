# Delta for currency-rate

Shared data of the examples:

- `frank` is `[{ date: '2026-12-23', base: 'USD', quote: 'EUR', rate: 0.8 }, { date: '2026-12-23', base: 'USD', quote: 'UAH', rate: 40 }]`. The rates are examples.

## ADDED Requirements

### Requirement: Rates of Frankfurter

`FrankfurterSource.fetchRates()` SHALL send one GET request to `https://api.frankfurter.dev/v2/rates?base=USD&quotes=UAH,EUR&providers=NBU`. It SHALL give the USD value of 1 UAH and of 1 EUR, with the older date of the two rates. It SHALL throw for a response that has a wrong form or no rate of UAH or EUR.

#### Scenario: Frankfurter rates become USD rates

- **GIVEN** Frankfurter answers with `frank`
- **WHEN** `fetchRates()` runs
- **THEN** the result has `UAH` 0.025 and `EUR` 1.25, with the date 2026-12-23
- **AND** the source sent one request to the URL of the requirement

#### Scenario: Older date wins

- **GIVEN** Frankfurter answers with `frank`, and the `EUR` item has the date `2026-12-22`
- **WHEN** `fetchRates()` runs
- **THEN** the result has the date 2026-12-22

#### Scenario: Missing currency is refused

- **GIVEN** Frankfurter answers with only the `EUR` item of `frank`
- **WHEN** `fetchRates()` runs
- **THEN** it throws an error that has `UAH`

#### Scenario: Wrong Frankfurter response is refused (SEC-08.5)

- **WHEN** `fetchRates()` runs four times with one wrong field in the `UAH` item of `frank`: the rate 0, the rate `"40"`, the base `EUR` and the date `23.12.2026`
- **THEN** each call throws
