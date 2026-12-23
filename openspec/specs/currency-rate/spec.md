# currency-rate

## Purpose

The worker keeps the USD value of the hryvnia and the euro. It reads the official rates of the National Bank of Ukraine each day. The feed uses the rates to compare each salary with a minimum salary for a month in USD.

Shared data of the examples:

- `bank` is `[{ cc: 'USD', rate: 40, exchangedate: '23.12.2026' }, { cc: 'EUR', rate: 44, exchangedate: '23.12.2026' }, { cc: 'PLN', rate: 10, exchangedate: '23.12.2026' }]`. The rates are examples.
- A database test has the rates `USD` 1, `EUR` 1.1 and `UAH` 0.025.

## Requirements

### Requirement: Rates of the bank

`toUsdRates()` SHALL give the USD value of 1 UAH and of 1 EUR, with the date of the bank. It SHALL throw for a response with no positive rate of USD or EUR, or with a wrong date.

#### Scenario: Bank rates become USD rates

- **WHEN** `toUsdRates(bank)` runs
- **THEN** the result has `UAH` 0.025 and `EUR` 1.1, with the date 2026-12-23
- **AND** the result has no `PLN`

#### Scenario: Response with no dollar is refused (SEC-08.5)

- **WHEN** `toUsdRates()` runs with only the EUR item of `bank`, and then with the USD rate 0
- **THEN** each call throws

#### Scenario: Wrong date is refused (SEC-08.5)

- **WHEN** `toUsdRates()` runs with the USD date `31.02.2026`, and then with `2026-12-23`
- **THEN** each call throws

### Requirement: Daily rates

`CurrencyRateJob` SHALL write the rates of UAH and EUR each day at 09:00 Kyiv time. A failed read SHALL change no rate.

#### Scenario: Job writes the rates

- **GIVEN** `currency_rate` has only `USD` with 1, and the bank answers with `bank`
- **WHEN** the job runs
- **THEN** `currency_rate` has `USD` 1, `UAH` 0.025 and `EUR` 1.1

#### Scenario: Failed read keeps the old rates

- **GIVEN** the bank answers with the status 500
- **WHEN** the job runs
- **THEN** the job throws, and the 3 rates did not change

#### Scenario: Rate job has its schedule

- **WHEN** the test builds the handlers of `worker.module.ts`
- **THEN** a handler has the queue `currency-rate` and the schedule `0 9 * * *`

### Requirement: Monthly salary in USD

`monthlySalaryUsdSql()` SHALL give the highest amount of the salary of a posting for one month in USD. It SHALL give null when the posting has no salary or its currency has no rate.

#### Scenario: Salaries of each period

- **GIVEN** the postings P1 (`1000`–`2000` EUR for a month), P2 (`24000` USD for a year), P3 (`20` USD for an hour) and P4 (no salary)
- **WHEN** a query selects `monthlySalaryUsdSql()` for them
- **THEN** the values are 2200, 2000, 3200 and null

#### Scenario: Currency with no rate

- **GIVEN** `currency_rate` has only `USD`, and a posting has the salary `40000` UAH for a month
- **WHEN** a query selects `monthlySalaryUsdSql()` for it
- **THEN** the value is null

#### Scenario: Largest salary for an hour

- **GIVEN** a posting has the salary `2147483647` USD for an hour
- **WHEN** a query selects `monthlySalaryUsdSql()` for it
- **THEN** the value is 343597383520
