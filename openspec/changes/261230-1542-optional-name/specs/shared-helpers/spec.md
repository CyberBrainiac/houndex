# Delta for shared-helpers

## ADDED Requirements

### Requirement: Name to show

`displayName({ name, email })` SHALL give the name. With an empty name, it SHALL give the part of the email before `@`.

#### Scenario: Name is there

- **WHEN** the code calls `displayName({ name: 'Ada', email: 'a@example.com' })`
- **THEN** the result is `Ada`

#### Scenario: Name is empty

- **WHEN** the code calls `displayName({ name: '', email: 'anna.k@example.com' })`
- **THEN** the result is `anna.k`
