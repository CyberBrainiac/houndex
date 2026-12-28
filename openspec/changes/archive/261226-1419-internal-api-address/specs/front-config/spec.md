# Delta for front-config

## ADDED Requirements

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
