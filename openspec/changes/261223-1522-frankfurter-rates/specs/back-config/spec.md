# Delta for back-config

## MODIFIED Requirements

### Requirement: Currency rate sources variable

`parseEnv()` SHALL accept `CURRENCY_RATE_SOURCES` as a comma-separated list of the IDs of `CURRENCY_SOURCE_IDS`, with one or more IDs and no repeats. The result SHALL be an array of the IDs in the same order. The default SHALL be `nbu,frankfurter`.

#### Scenario: Missing currency sources are the default (SEC-07.3)

- **WHEN** `parseEnv(base)` runs
- **THEN** the result has `CURRENCY_RATE_SOURCES: ['nbu', 'frankfurter']`

#### Scenario: Order of the currency sources stays

- **WHEN** `parseEnv({ ...base, CURRENCY_RATE_SOURCES: 'frankfurter, nbu' })` runs
- **THEN** the result has `CURRENCY_RATE_SOURCES: ['frankfurter', 'nbu']`

#### Scenario: Empty currency sources stop the start (SEC-07.3)

- **WHEN** `parseEnv({ ...base, CURRENCY_RATE_SOURCES: '' })` runs
- **THEN** it throws an `EnvError`
- **AND** the message has `CURRENCY_RATE_SOURCES`

#### Scenario: Unknown currency source stops the start (SEC-07.3)

- **WHEN** `parseEnv({ ...base, CURRENCY_RATE_SOURCES: 'nbu,mybank' })` runs
- **THEN** it throws an `EnvError`
- **AND** the message has `CURRENCY_RATE_SOURCES` and does not have `mybank`

#### Scenario: Repeated currency source stops the start (SEC-07.3)

- **WHEN** `parseEnv({ ...base, CURRENCY_RATE_SOURCES: 'nbu,nbu' })` runs
- **THEN** it throws an `EnvError`
- **AND** the message has `CURRENCY_RATE_SOURCES`
