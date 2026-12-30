# Delta for back-config

## ADDED Requirements

### Requirement: Secret of the email codes

`parseEnv()` SHALL accept `AUTH_CODE_SECRET` with 43 to 128 characters of `A-Z`, `a-z`, `0-9`, `_` and `-`. The variable SHALL have no default and is optional.

#### Scenario: Missing secret is accepted (SEC-07.3)

- **WHEN** `parseEnv(base)` runs
- **THEN** the result has no `AUTH_CODE_SECRET`

#### Scenario: Short secret stops the start (SEC-07.3)

- **WHEN** `parseEnv({ ...base, AUTH_CODE_SECRET: 'short-value' })` runs
- **THEN** it throws an `EnvError`
- **AND** the message has `AUTH_CODE_SECRET` and does not have `short-value`
