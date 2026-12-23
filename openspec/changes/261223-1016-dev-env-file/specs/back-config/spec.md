# back-config — delta

Shared data of the examples:

- `file` is an env file in a temporary folder with the line `APP_VERSION=from-file`. The shell has no `APP_VERSION`.

## ADDED Requirements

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
