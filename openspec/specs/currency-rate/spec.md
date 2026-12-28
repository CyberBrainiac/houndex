# currency-rate

## Purpose

The worker keeps the USD value of the hryvnia and the euro. It reads the rates from a currency source each day, and at its start when the saved rates are missing, old or not from the main source. `CURRENCY_RATE_SOURCES` gives the main source and the backup sources. The feed uses the rates to compare each salary with a minimum salary for a month in USD.

Shared data of the examples:

- `bank` is `[{ cc: 'USD', rate: 40, exchangedate: '23.12.2026' }, { cc: 'EUR', rate: 44, exchangedate: '23.12.2026' }, { cc: 'PLN', rate: 10, exchangedate: '23.12.2026' }]`. The rates are examples.
- A database test has the rates `USD` 1, `EUR` 1.1 and `UAH` 0.025.
- `now` is 2026-12-23T07:00:00Z: 09:00 Kyiv time.
- `main` and `backup` are fake currency sources with the IDs `main` and `backup`. The order is `['main', 'backup']`.
- `good` is `{ rateDate: 2026-12-23, rates: { UAH: 0.025, EUR: 1.1 } }`. The rates are examples.
- A database test makes the job with the source `nbu` and a fake transport.
- `frank` is `[{ date: '2026-12-23', base: 'USD', quote: 'EUR', rate: 0.8 }, { date: '2026-12-23', base: 'USD', quote: 'UAH', rate: 40 }]`. The rates are examples.
- In "Rates at the worker start", the time is 2026-12-23T12:00:00Z, and the order of the sources is `['nbu', 'frankfurter']`.
- `fresh` is the 3 rates, where `UAH` and `EUR` have the source `nbu` and the `updated_at` 2026-12-23T07:00:00Z.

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

`CurrencyRateJob` SHALL write the rates of UAH and EUR each day at 09:00 Kyiv time, with the ID of their currency source. It SHALL write both rates or none. A failed read SHALL change no rate. The row of USD SHALL NOT change.

#### Scenario: Job writes the rates

- **GIVEN** `currency_rate` has only `USD` with 1 and no source, and the bank answers with `bank`
- **WHEN** the job runs
- **THEN** `currency_rate` has `USD` 1, `UAH` 0.025 and `EUR` 1.1
- **AND** `UAH` and `EUR` have the source `nbu`, and `USD` has no source

#### Scenario: Backup rates replace the main rates

- **GIVEN** the 3 rates exist, and `UAH` and `EUR` have the source `nbu`
- **AND** the reader gives the `UAH` rate 0.02, the `EUR` rate 1.2 and the source `backup`
- **WHEN** the job runs
- **THEN** `UAH` is 0.02 and `EUR` is 1.2, and both have the source `backup`

#### Scenario: Failed read keeps the old rates

- **GIVEN** the bank answers with the status 500 and an HTML page
- **WHEN** the job runs
- **THEN** the job throws, and the 3 rates did not change

#### Scenario: Rate job has its schedule

- **WHEN** the test builds the handlers of `worker.module.ts`
- **THEN** a handler has the queue `currency-rate` and the schedule `0 9 * * *`

#### Scenario: Job gives the read error to the queue

- **GIVEN** the reader rejects with an `AggregateError`
- **WHEN** the job runs
- **THEN** the job throws the same error, so the queue retries the job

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

### Requirement: Rates from the first good source

`CurrencyRateReader.read(now)` SHALL read the currency sources in their order. It SHALL give the rates and the ID of the first source with good rates, and SHALL NOT read the sources after it.
Good rates are finite numbers more than 0 with a date at most 7 days before or after `now`. For each source with an error or with no good rates, the reader SHALL log one warning with the source ID. When no source gives good rates, it SHALL throw an `AggregateError` with one error for each source.

#### Scenario: Main source gives the rates

- **GIVEN** `main` gives `good`
- **WHEN** `read(now)` runs
- **THEN** the result has the rates and the date of `good`, and the source `main`
- **AND** `backup` gets no call

#### Scenario: Backup source after an error

- **GIVEN** `main` throws, and `backup` gives `good`
- **WHEN** `read(now)` runs
- **THEN** the result has the rates of `good` and the source `backup`
- **AND** the log has one warning with `main`

#### Scenario: Backup source after an old date

- **GIVEN** `main` gives the rates of `good` with the date 2026-12-15, and `backup` gives `good`
- **WHEN** `read(now)` runs
- **THEN** the result has the source `backup`

#### Scenario: Date of the next work day is good

- **GIVEN** `main` gives the rates of `good` with the date 2026-12-28
- **WHEN** `read(now)` runs
- **THEN** the result has the source `main`

#### Scenario: Wrong rate is refused (SEC-08.5)

- **GIVEN** `backup` gives `good`
- **WHEN** `read(now)` runs three times, and `main` gives the `UAH` rate 0, then -1, then `Infinity`
- **THEN** each result has the source `backup`

#### Scenario: All sources fail

- **GIVEN** `main` and `backup` throw
- **WHEN** `read(now)` runs
- **THEN** it rejects with an `AggregateError` that has 2 errors

### Requirement: Currency source check

When the worker starts, `CurrencyRateReader` SHALL check each source ID of the order. An ID with no source or with two sources SHALL stop the start. A source with a host or limits that are not in `ALLOWED_HOSTS` SHALL stop the start.

#### Scenario: Missing source stops the start

- **GIVEN** the sources have only `main`
- **WHEN** the worker starts with the order `['main', 'backup']`
- **THEN** the start rejects with an error that has `backup`

#### Scenario: Host outside the allowlist stops the start (SEC-08.1)

- **GIVEN** `ALLOWED_HOSTS` does not have the host of `main`
- **WHEN** the worker starts with the order `['main']`
- **THEN** the start rejects with an error that has `main`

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
