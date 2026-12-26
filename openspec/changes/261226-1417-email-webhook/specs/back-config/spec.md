# Delta for back-config

## ADDED Requirements

### Requirement: Resend webhook secret variable

`parseEnv()` SHALL accept `RESEND_WEBHOOK_SECRET` with `whsec_` and then 20 to 100 base64 characters. The variable SHALL be optional and SHALL have no default.

#### Scenario: Missing webhook secret is allowed

- **WHEN** `parseEnv(base)` runs
- **THEN** the result has no `RESEND_WEBHOOK_SECRET`

#### Scenario: Wrong webhook secret stops the start (SEC-07.3)

- **WHEN** `parseEnv({ ...base, RESEND_WEBHOOK_SECRET: 'my-secret-value' })` runs
- **THEN** it throws an `EnvError`
- **AND** the message has `RESEND_WEBHOOK_SECRET` and does not have `my-secret-value`
