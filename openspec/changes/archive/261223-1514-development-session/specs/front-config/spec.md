# Delta for front-config

## ADDED Requirements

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

## REMOVED Requirements

### Requirement: Demo mode switch

Reason: the demo mode goes away (DS8). The development session replaces it.
