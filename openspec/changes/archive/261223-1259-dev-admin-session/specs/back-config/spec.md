# Delta for back-config

## ADDED Requirements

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
