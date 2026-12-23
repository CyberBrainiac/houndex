# Delta for input-validation

## MODIFIED Requirements

### Requirement: Page size

A list query SHALL have `take` from 1 to 100 and `skip` from 0 to 2147483647. When the query has no `take`, `take` SHALL be 20. When the query has no `skip`, `skip` SHALL be 0.

#### Scenario: Page size above the maximum is rejected (SEC-09.2)

- **WHEN** the client sends `GET /probe?take=10000`
- **THEN** the back app returns `400`
- **AND** the body has `metadata.errorCode: 'VALIDATION_FAILED'`

#### Scenario: Skip above the maximum is rejected (SEC-09.2)

- **WHEN** the client sends `GET /probe?skip=99999999999999999999`
- **THEN** the back app returns `400`
- **AND** the body has `metadata.errorCode: 'VALIDATION_FAILED'`

#### Scenario: Default page size (SEC-09.2)

- **WHEN** the client sends `GET /probe`
- **THEN** the back app returns `200`
- **AND** `data` has `take: 20` and `skip: 0` as numbers
