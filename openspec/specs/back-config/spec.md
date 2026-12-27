# back-config

## Purpose

The back app checks its env variables when it starts. In development, it loads them from `apps/back/.env`.

Shared data of the examples:

- The unit test calls `parseEnv(source)` with a plain object as `source`.
- `base` is `{ DATABASE_URL: 'postgresql://u:p@127.0.0.1:5432/db' }`: the smallest source that `parseEnv()` accepts (change `261217-1318`).
- `file` is an env file in a temporary folder with the line `APP_VERSION=from-file`. The shell has no `APP_VERSION` (change `261223-1016`).

## Requirements

### Requirement: Env check at startup

The back app SHALL check each variable of the schema of `parseEnv()` before it starts. A missing variable SHALL get its default value. A wrong value SHALL stop the start with an `EnvError`. The message of the `EnvError` SHALL name each wrong variable and SHALL NOT have its value.
The defaults of `PORT` and `CORS_ORIGIN` SHALL be 3000 and `http://localhost:3001`.

#### Scenario: Missing values get defaults (SEC-07.3)

- **WHEN** `parseEnv(base)` runs
- **THEN** the result has `PORT: 3000` and `CORS_ORIGIN: 'http://localhost:3001'`

#### Scenario: Wrong port stops the start (SEC-07.3)

- **WHEN** `parseEnv({ ...base, PORT: 'abc' })` runs
- **THEN** it throws an `EnvError`
- **AND** the message has `PORT`

#### Scenario: Wrong origin stops the start (SEC-07.3)

- **WHEN** `parseEnv({ ...base, CORS_ORIGIN: 'https://app.example/path' })` runs
- **THEN** it throws an `EnvError`
- **AND** the message has `CORS_ORIGIN`

#### Scenario: Error message has no values (SEC-07.3)

- **WHEN** `parseEnv({ ...base, CORS_ORIGIN: 'secret-value-123' })` runs
- **THEN** it throws an `EnvError`
- **AND** the message does not have `secret-value-123`

### Requirement: App version variable

`parseEnv()` SHALL accept `APP_VERSION` with 1 to 64 characters of `A-Z`, `a-z`, `0-9`, `.`, `_` and `-`. The default SHALL be `unknown`.

#### Scenario: Missing version is unknown (SEC-07.3)

- **WHEN** `parseEnv(base)` runs
- **THEN** the result has `APP_VERSION: 'unknown'`

#### Scenario: Wrong version stops the start (SEC-07.3)

- **WHEN** `parseEnv({ ...base, APP_VERSION: 'v1 <script>' })` runs
- **THEN** it throws an `EnvError`
- **AND** the message has `APP_VERSION`

### Requirement: Trusted proxy variable

`parseEnv()` SHALL accept `TRUST_PROXY` as an integer from 0 to 5. The default SHALL be 0.

#### Scenario: Missing proxy count is 0 (SEC-07.3)

- **WHEN** `parseEnv(base)` runs
- **THEN** the result has `TRUST_PROXY: 0`

#### Scenario: Wrong proxy count stops the start (SEC-07.3)

- **WHEN** `parseEnv({ ...base, TRUST_PROXY: 'true' })` runs
- **THEN** it throws an `EnvError`
- **AND** the message has `TRUST_PROXY`

### Requirement: Log format variable

`parseEnv()` SHALL accept `LOG_FORMAT` `text` or `json`. The default SHALL be `text`.

#### Scenario: Missing log format is text (SEC-07.3)

- **WHEN** `parseEnv(base)` runs
- **THEN** the result has `LOG_FORMAT: 'text'`

#### Scenario: Wrong log format stops the start (SEC-07.3)

- **WHEN** `parseEnv({ ...base, LOG_FORMAT: 'xml' })` runs
- **THEN** it throws an `EnvError`
- **AND** the message has `LOG_FORMAT`

### Requirement: Database URL variable

`parseEnv()` SHALL require `DATABASE_URL`: a URL with the protocol `postgresql:` or `postgres:` and a host. It SHALL have no default.

#### Scenario: Missing database URL stops the start (SEC-07.3)

- **WHEN** `parseEnv({})` runs
- **THEN** it throws an `EnvError`
- **AND** the message has `DATABASE_URL`

#### Scenario: Wrong database protocol stops the start (SEC-07.3)

- **WHEN** `parseEnv({ DATABASE_URL: 'mysql://u:p@127.0.0.1/db' })` runs
- **THEN** it throws an `EnvError`
- **AND** the message has `DATABASE_URL`
- **AND** the message does not have `u:p`

#### Scenario: Postgres URL is accepted (SEC-07.3)

- **WHEN** `parseEnv({ DATABASE_URL: 'postgres://u:p@db.example:5432/app' })` runs
- **THEN** the result has `DATABASE_URL: 'postgres://u:p@db.example:5432/app'`

### Requirement: Pool size variable

`parseEnv()` SHALL accept `DATABASE_POOL_MAX` as an integer from 1 to 20. The default SHALL be 5.

#### Scenario: Missing pool size is 5 (SEC-07.3)

- **WHEN** `parseEnv(base)` runs
- **THEN** the result has `DATABASE_POOL_MAX: 5`

#### Scenario: Wrong pool size stops the start (SEC-07.3)

- **WHEN** `parseEnv({ ...base, DATABASE_POOL_MAX: '50' })` runs
- **THEN** it throws an `EnvError`
- **AND** the message has `DATABASE_POOL_MAX`

### Requirement: Scraper sites variable

`parseEnv()` SHALL accept `SCRAPER_SITES` as a comma-separated list of values of `Site`, with no repeats. The result SHALL be an array of site IDs. An empty value SHALL give an empty array. The default SHALL be `djinni,dou,happymonday`.

#### Scenario: Missing scraper sites are all sites (SEC-07.3)

- **WHEN** `parseEnv(base)` runs
- **THEN** the result has `SCRAPER_SITES: ['djinni', 'dou', 'happymonday']`

#### Scenario: Empty scraper sites turn all sites off (SEC-07.3)

- **WHEN** `parseEnv({ ...base, SCRAPER_SITES: '' })` runs
- **THEN** the result has `SCRAPER_SITES: []`

#### Scenario: Unknown site stops the start (SEC-07.3)

- **WHEN** `parseEnv({ ...base, SCRAPER_SITES: 'dou,workua' })` runs
- **THEN** it throws an `EnvError`
- **AND** the message has `SCRAPER_SITES`

### Requirement: Env file in development

In development, the back app and the worker SHALL load `apps/back/.env` into `process.env` before `parseEnv()` runs. A variable of the shell SHALL win over the file. A missing file SHALL NOT stop the start. Outside development, they SHALL NOT load an env file.

#### Scenario: Env file gives the variables

- **GIVEN** `NODE_ENV=development`
- **WHEN** `loadEnvFile(file)` runs
- **THEN** `process.env.APP_VERSION` is `from-file`

#### Scenario: Variable of the shell wins over the file

- **GIVEN** `NODE_ENV=development` and `APP_VERSION=from-shell` in the shell
- **WHEN** `loadEnvFile(file)` runs
- **THEN** `process.env.APP_VERSION` is `from-shell`

#### Scenario: Missing env file is no error

- **GIVEN** `NODE_ENV=development`, and `file` does not exist
- **WHEN** `loadEnvFile(file)` runs
- **THEN** it throws no error
- **AND** `process.env.APP_VERSION` has no value

#### Scenario: No env file outside development (SEC-07.1)

- **GIVEN** `NODE_ENV` is `production`, `test` or not set
- **WHEN** `loadEnvFile(file)` runs
- **THEN** `process.env.APP_VERSION` has no value

### Requirement: Env example of the back app

A copy of `apps/back/.env.example` with a value for `DATABASE_URL` SHALL pass the check of `parseEnv()`. Each other variable SHALL get its default value.

#### Scenario: Copy of the example passes the check (SEC-07.3)

- **GIVEN** the variables of `apps/back/.env.example`, with the `DATABASE_URL` of `base`
- **WHEN** `parseEnv()` runs with these variables
- **THEN** the result is equal to the result of `parseEnv(base)`

### Requirement: Development admin token variable

`parseEnv()` SHALL accept `DEV_ADMIN_TOKEN` with 32 to 128 characters of `A-Z`, `a-z`, `0-9`, `_` and `-`. The variable SHALL be optional, with no default.

#### Scenario: Missing token has no value (SEC-07.3)

- **WHEN** `parseEnv(base)` runs
- **THEN** the result has no `DEV_ADMIN_TOKEN`

#### Scenario: Short token stops the start (SEC-07.3)

- **WHEN** `parseEnv({ ...base, DEV_ADMIN_TOKEN: 'short-token' })` runs
- **THEN** it throws an `EnvError`
- **AND** the message has `DEV_ADMIN_TOKEN`
- **AND** the message does not have `short-token`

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

### Requirement: Saved pages variable

`parseEnv()` SHALL accept `SCRAPER_SAVE_PAGES` with `true` or no value. Each other value SHALL throw an `EnvError` that names the variable.

#### Scenario: Saved pages are on

- **WHEN** `parseEnv({ ...base, SCRAPER_SAVE_PAGES: 'true' })` runs
- **THEN** the result has `SCRAPER_SAVE_PAGES: 'true'`

#### Scenario: Saved pages are off by default

- **WHEN** `parseEnv(base)` runs
- **THEN** the result has no `SCRAPER_SAVE_PAGES`

#### Scenario: Wrong value stops the start (SEC-07.3)

- **WHEN** `parseEnv({ ...base, SCRAPER_SAVE_PAGES: 'yes' })` runs
- **THEN** it throws an `EnvError`
- **AND** the message has `SCRAPER_SAVE_PAGES`

### Requirement: Resend key variable

`parseEnv()` SHALL accept `RESEND_API_KEY` with `re_` and then 10 to 100 characters of `A-Z`, `a-z`, `0-9` and `_`. The variable SHALL be optional and SHALL have no default.

#### Scenario: Missing Resend key is allowed

- **WHEN** `parseEnv(base)` runs
- **THEN** the result has no `RESEND_API_KEY`

#### Scenario: Wrong Resend key stops the start (SEC-07.3)

- **WHEN** `parseEnv({ ...base, RESEND_API_KEY: 'my-secret-key' })` runs
- **THEN** it throws an `EnvError`
- **AND** the message has `RESEND_API_KEY` and does not have `my-secret-key`

### Requirement: Resend webhook secret variable

`parseEnv()` SHALL accept `RESEND_WEBHOOK_SECRET` with `whsec_` and then 20 to 100 base64 characters. The variable SHALL be optional and SHALL have no default.

#### Scenario: Missing webhook secret is allowed

- **WHEN** `parseEnv(base)` runs
- **THEN** the result has no `RESEND_WEBHOOK_SECRET`

#### Scenario: Wrong webhook secret stops the start (SEC-07.3)

- **WHEN** `parseEnv({ ...base, RESEND_WEBHOOK_SECRET: 'my-secret-value' })` runs
- **THEN** it throws an `EnvError`
- **AND** the message has `RESEND_WEBHOOK_SECRET` and does not have `my-secret-value`
