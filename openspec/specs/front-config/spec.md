# front-config

## Purpose

The front app checks its env variables for each Next.js command and sets the build output.

Shared data of the examples:

For the requirements "Env check of the front app" and "Env check of each command":

- The unit test calls `parseFrontEnv(source, phase)` with a plain object as `source`.
- `build`, `dev` and `start` are the phase constants `PHASE_PRODUCTION_BUILD`, `PHASE_DEVELOPMENT_SERVER` and `PHASE_PRODUCTION_SERVER` of `next/constants`.

## Requirements

### Requirement: Env check of the front app

`parseFrontEnv()` SHALL check `NEXT_PUBLIC_API_URL` and `CSP_MODE`. A wrong value SHALL throw a `FrontEnvError`. Its message SHALL name each wrong variable and SHALL NOT have its value.

| Variable              | Valid value                                                           | Missing value                                                      |
| --------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `NEXT_PUBLIC_API_URL` | An `http` or `https` URL with no query, no hash and no `/` at the end | `build`: error. `dev`: `http://localhost:3000`. `start`: accepted. |
| `CSP_MODE`            | `enforce` or `report-only`                                            | `report-only` in each phase                                        |

#### Scenario: Build without the API URL stops (SEC-07.3)

- **WHEN** `parseFrontEnv({}, build)` runs
- **THEN** it throws a `FrontEnvError`
- **AND** the message has `NEXT_PUBLIC_API_URL`

#### Scenario: Dev server gets the defaults

- **WHEN** `parseFrontEnv({}, dev)` runs
- **THEN** the result is `{ NEXT_PUBLIC_API_URL: 'http://localhost:3000', CSP_MODE: 'report-only' }`

#### Scenario: Valid values pass

- **WHEN** `parseFrontEnv({ NEXT_PUBLIC_API_URL: 'https://api.example/v1', CSP_MODE: 'enforce' }, build)` runs
- **THEN** the result is `{ NEXT_PUBLIC_API_URL: 'https://api.example/v1', CSP_MODE: 'enforce' }`

#### Scenario: Wrong API URL stops (SEC-07.3)

- **WHEN** `parseFrontEnv({ NEXT_PUBLIC_API_URL: 'localhost:3000' }, build)` runs
- **THEN** it throws a `FrontEnvError`
- **AND** the message has `NEXT_PUBLIC_API_URL`

#### Scenario: Wrong CSP mode stops (SEC-07.3)

- **WHEN** `parseFrontEnv({ CSP_MODE: 'enforced' }, start)` runs
- **THEN** it throws a `FrontEnvError`
- **AND** the message has `CSP_MODE`
- **AND** the message does not have `enforced`

#### Scenario: Start without the API URL passes

- **WHEN** `parseFrontEnv({}, start)` runs
- **THEN** it does not throw
- **AND** the result has `CSP_MODE: 'report-only'`

### Requirement: Env check of each command

`next.config.ts` SHALL call `parseFrontEnv()` with `process.env` and the phase of the command, so a wrong value stops `next build`, `next dev` and `next start`.

#### Scenario: Config of the build checks the env (SEC-07.3)

- **GIVEN** `NEXT_PUBLIC_API_URL` is not set
- **WHEN** the test calls the default export of `next.config.ts` with `build`
- **THEN** it throws a `FrontEnvError`

### Requirement: Standalone output switch

`parseFrontEnv()` SHALL accept `NEXT_STANDALONE` `true` or no value. Each other value SHALL throw a `FrontEnvError` that names `NEXT_STANDALONE`. When the value is `true`, the config of `next.config.ts` SHALL have `output: 'standalone'`.

#### Scenario: Standalone switch gives the standalone output

- **GIVEN** `NEXT_PUBLIC_API_URL` is `http://localhost:3000` and `NEXT_STANDALONE` is `true`
- **WHEN** the test calls the default export of `next.config.ts` with `build`
- **THEN** the config has `output: 'standalone'` and an `outputFileTracingRoot`

#### Scenario: Wrong standalone switch stops (SEC-07.3)

- **WHEN** `parseFrontEnv({ NEXT_PUBLIC_API_URL: 'http://localhost:3000', NEXT_STANDALONE: 'yes' }, build)` runs
- **THEN** it throws a `FrontEnvError`
- **AND** the message has `NEXT_STANDALONE`

### Requirement: Development token of the front app

`parseFrontEnv()` SHALL accept `DEV_ADMIN_TOKEN` with 32 to 128 characters of `A-Z`, `a-z`, `0-9`, `_` and `-`, or no value. Each other value SHALL throw a `FrontEnvError` that names `DEV_ADMIN_TOKEN` and does not have the value.

#### Scenario: Development token passes

- **WHEN** `parseFrontEnv({ DEV_ADMIN_TOKEN: <a text of 43 letters> }, dev)` runs
- **THEN** the result has `DEV_ADMIN_TOKEN` with this text

#### Scenario: Missing development token has no value

- **WHEN** `parseFrontEnv({}, dev)` runs
- **THEN** the result has no key `DEV_ADMIN_TOKEN`

#### Scenario: Short development token stops (SEC-07.3)

- **WHEN** `parseFrontEnv({ DEV_ADMIN_TOKEN: 'short-token' }, dev)` runs
- **THEN** it throws a `FrontEnvError`
- **AND** the message has `DEV_ADMIN_TOKEN`
- **AND** the message does not have `short-token`

### Requirement: Internal API address variable

`parseFrontEnv()` SHALL accept `API_INTERNAL_URL` as an `http` or `https` URL with no query, no hash and no `/` at the end. The variable SHALL be optional in each phase. A wrong value SHALL throw a `FrontEnvError` with the name of the variable and without the value.

#### Scenario: Internal address passes

- **WHEN** the code calls `parseFrontEnv({ API_INTERNAL_URL: 'http://back:3000' }, PHASE_PRODUCTION_SERVER)`
- **THEN** the result has `API_INTERNAL_URL: 'http://back:3000'`

#### Scenario: Missing internal address passes

- **WHEN** the code calls `parseFrontEnv({}, PHASE_PRODUCTION_SERVER)`
- **THEN** the result has no key `API_INTERNAL_URL`

#### Scenario: Wrong internal address stops (SEC-07.3)

- **WHEN** the code calls `parseFrontEnv({ API_INTERNAL_URL: 'back:3000/' }, PHASE_PRODUCTION_SERVER)`
- **THEN** it throws a `FrontEnvError`
- **AND** the message has `API_INTERNAL_URL` and does not have `back:3000/`
