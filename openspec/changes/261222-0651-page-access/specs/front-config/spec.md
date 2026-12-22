# Delta for front-config

## ADDED Requirements

### Requirement: Demo mode switch

`parseFrontEnv()` SHALL accept `DEMO_MODE` `true` or no value. Each other value SHALL throw a `FrontEnvError` that names `DEMO_MODE`.

#### Scenario: Demo mode is on

- **WHEN** `parseFrontEnv({ DEMO_MODE: 'true' }, start)` runs
- **THEN** the result has `DEMO_MODE: 'true'`

#### Scenario: Demo mode is off by default

- **WHEN** `parseFrontEnv({}, start)` runs
- **THEN** the result has no key `DEMO_MODE`

#### Scenario: Wrong demo mode stops (SEC-07.3)

- **WHEN** `parseFrontEnv({ DEMO_MODE: 'yes' }, start)` runs
- **THEN** it throws a `FrontEnvError`
- **AND** the message has `DEMO_MODE`
