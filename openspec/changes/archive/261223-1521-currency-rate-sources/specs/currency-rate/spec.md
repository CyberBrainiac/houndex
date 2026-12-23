# Delta for currency-rate

Shared data of the examples:

- `now` is 2026-12-23T07:00:00Z: 09:00 Kyiv time.
- `main` and `backup` are fake currency sources with the IDs `main` and `backup`. The order is `['main', 'backup']`.
- `good` is `{ rateDate: 2026-12-23, rates: { UAH: 0.025, EUR: 1.1 } }`. The rates are examples.
- A database test makes the job with the source `nbu` and a fake transport.

## ADDED Requirements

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

## MODIFIED Requirements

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
