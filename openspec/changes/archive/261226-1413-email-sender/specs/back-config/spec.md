# Delta for back-config

## ADDED Requirements

### Requirement: Resend key variable

`parseEnv()` SHALL accept `RESEND_API_KEY` with `re_` and then 10 to 100 characters of `A-Z`, `a-z`, `0-9` and `_`. The variable SHALL be optional and SHALL have no default.

#### Scenario: Missing Resend key is allowed

- **WHEN** `parseEnv(base)` runs
- **THEN** the result has no `RESEND_API_KEY`

#### Scenario: Wrong Resend key stops the start (SEC-07.3)

- **WHEN** `parseEnv({ ...base, RESEND_API_KEY: 'my-secret-key' })` runs
- **THEN** it throws an `EnvError`
- **AND** the message has `RESEND_API_KEY` and does not have `my-secret-key`
