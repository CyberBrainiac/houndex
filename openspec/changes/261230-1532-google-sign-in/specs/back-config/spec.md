# Delta for back-config

## ADDED Requirements

### Requirement: Google client ID variable

`parseEnv()` SHALL accept `GOOGLE_CLIENT_ID` as digits, `-`, letters or digits, and `.apps.googleusercontent.com`. The variable SHALL have no default and is optional.

#### Scenario: Missing client ID is accepted (SEC-07.3)

- **WHEN** `parseEnv(base)` runs
- **THEN** the result has no `GOOGLE_CLIENT_ID`

#### Scenario: Correct client ID is accepted (SEC-07.3)

- **WHEN** `parseEnv({ ...base, GOOGLE_CLIENT_ID: '1-test.apps.googleusercontent.com' })` runs
- **THEN** the result has this value

#### Scenario: Wrong client ID stops the start (SEC-07.3)

- **WHEN** `parseEnv({ ...base, GOOGLE_CLIENT_ID: 'my-client' })` runs
- **THEN** it throws an `EnvError`
- **AND** the message has `GOOGLE_CLIENT_ID`
