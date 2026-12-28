# notification-setting

## Purpose

A customer chooses if the new vacancies come by email. The digest is off until the customer turns it on. The choice belongs to the account and goes away with it.

Shared data of the examples:

- U1 and U2 are customers with an `app_user` row. "The session of U1" is a request with a session of the mock verifier.
- "The digest of U1 is on since T" means: U1 has a `notification_setting` row with `email_digest_since` T.
- Each response of the settings also has `emailStopped`. It is `false`, except where a scenario gives another value.
- The database test empties `notification_setting` before each test.

## Requirements

### Requirement: Read the notification settings

`GET /notification-settings` SHALL return the settings of the customer of the session. With no saved settings, the email digest SHALL be off.

#### Scenario: First settings are off

- **GIVEN** U1 has no `notification_setting` row
- **WHEN** U1 sends `GET /notification-settings`
- **THEN** the response is `200` with `{ emailDigest: false }`

#### Scenario: Settings of another customer stay private (SEC-01.1)

- **GIVEN** the digest of U1 is on since `2026-12-20T10:00:00Z`
- **WHEN** U2 sends `GET /notification-settings`
- **THEN** the response is `200` with `{ emailDigest: false }`

#### Scenario: Read with no session (SEC-01.3)

- **WHEN** a client sends `GET /notification-settings` with no session
- **THEN** the response is `401`

### Requirement: Change the notification settings

`PUT /notification-settings` with `{ emailDigest }` SHALL save the choice of the customer of the session and SHALL return the new settings. A repeated `true` SHALL NOT change the time when the customer turned the digest on.

#### Scenario: Customer turns the digest on

- **WHEN** U1 sends `PUT /notification-settings` with `{ emailDigest: true }`
- **THEN** the response is `200` with `{ emailDigest: true }`
- **AND** U1 has a row with `email_digest_since` of the time of the request

#### Scenario: Second save keeps the time

- **GIVEN** the digest of U1 is on since `2026-12-20T10:00:00Z`
- **WHEN** U1 sends `PUT /notification-settings` with `{ emailDigest: true }`
- **THEN** `email_digest_since` of U1 is `2026-12-20T10:00:00Z`

#### Scenario: Customer turns the digest off

- **GIVEN** the digests of U1 and U2 are on
- **WHEN** U1 sends `PUT /notification-settings` with `{ emailDigest: false }`
- **THEN** the response is `200` with `{ emailDigest: false }`
- **AND** `email_digest_since` of U1 is `null`, and the digest of U2 is on

#### Scenario: Wrong settings are refused (SEC-02.1)

- **WHEN** U1 sends `PUT /notification-settings` with `{}`, `{ emailDigest: 'yes' }` and `{ emailDigest: true, userId: '<ID of U2>' }`
- **THEN** each response is `400`
- **AND** `notification_setting` has no row

#### Scenario: Change with no session (SEC-01.3)

- **WHEN** a client sends `PUT /notification-settings` with `{ emailDigest: true }` and no session
- **THEN** the response is `401`

#### Scenario: Change from another site is refused (SEC-01.12)

- **WHEN** U1 sends `PUT /notification-settings` with `{ emailDigest: true }` and `Sec-Fetch-Site: cross-site`
- **THEN** the response is `403`
- **AND** `notification_setting` has no row

#### Scenario: Session of a deleted account

- **GIVEN** the session has the ID of a customer with no `app_user` row
- **WHEN** the client sends `PUT /notification-settings` with `{ emailDigest: true }`
- **THEN** the response is `401`

#### Scenario: Settings go away with the account

- **GIVEN** the digest of U1 is on
- **WHEN** U1 sends `DELETE /me`
- **THEN** `notification_setting` has no row of U1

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
