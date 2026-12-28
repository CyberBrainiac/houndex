# Delta for notification-setting

Shared data of the examples: each response of the settings also has `emailStopped`. It is `false`, except where a scenario gives another value.

## ADDED Requirements

### Requirement: Stopped email in the settings

The notification settings SHALL have `emailStopped: true` when an event of the email service turned the digest off. When the customer turns the digest on again, the value SHALL be `false`. The response SHALL NOT have the reason.

#### Scenario: Settings tell about the stopped email

- **GIVEN** the digest of U1 is off with the reason `bounced`
- **WHEN** U1 sends `GET /notification-settings`
- **THEN** the response is `200` with `{ emailDigest: false, emailStopped: true }`

#### Scenario: Customer turns a stopped digest on again

- **GIVEN** the digest of U1 is off with the reason `complained`
- **WHEN** U1 sends `PUT /notification-settings` with `{ emailDigest: true }`
- **THEN** the response is `200` with `{ emailDigest: true, emailStopped: false }`
- **AND** `email_stop_reason` of U1 is `null`
