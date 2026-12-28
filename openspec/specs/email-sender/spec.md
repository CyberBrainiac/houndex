# email-sender

## Purpose

The back app sends a finished email through the email service Resend. With no API key, it writes a log line. A failed send tells the caller what to do next. The sender knows no type of email, so each feature can use it.

Shared data of the examples:

- `message` is an email message to `anna@example.com` with the subject `2 new vacancies on Houndex`, the text `Привіт`, the header `X-Test: 1` and the tag `digest_id: 'd1'`.
- The API key is `re_test_0123456789`. The idempotency key is `email-digest/d1`.
- The sender uses `createSafeFetch()` with a fake transport. The transport returns `200` with `{"id":"r1"}`, except where a scenario gives another response.
- "Resend returns `429 daily_quota_exceeded`" means: the status is `429`, and the body is JSON with `name: 'daily_quota_exceeded'`.

## Requirements

### Requirement: Email through Resend

`ResendEmailSender.send()` SHALL send one `POST https://api.resend.com/emails` with the email message as JSON. The request SHALL have the API key, the idempotency key and a `User-Agent`. The same message and key SHALL give the same bytes each time.

#### Scenario: Message goes to Resend

- **WHEN** `send(message, 'email-digest/d1')` runs
- **THEN** the transport gets 1 `POST` to `https://api.resend.com/emails`
- **AND** the headers have `Authorization: Bearer re_test_0123456789`, `Idempotency-Key: email-digest/d1`, `Content-Type: application/json` and `User-Agent: houndex-mailer/1.0`
- **AND** the body has `to: 'anna@example.com'`, the text `Привіт`, `headers: { 'X-Test': '1' }` and `tags: [{ name: 'digest_id', value: 'd1' }]`

#### Scenario: Repeated send has the same bytes

- **WHEN** `send()` runs with `message`, and then with `JSON.parse(JSON.stringify(message))`, with the same key
- **THEN** the bodies of the 2 requests are equal, byte for byte

#### Scenario: Sender does not retry

- **GIVEN** Resend returns `500 application_error`
- **WHEN** `send(message, 'email-digest/d1')` runs
- **THEN** the transport gets 1 request

### Requirement: Kinds of email errors

`ResendEmailSender.send()` SHALL reject each failure with an `EmailError`. The error SHALL have the kind of `design.md` §3 of change `261226-1413`. The error message SHALL NOT have the address, the API key or the content of the email.

#### Scenario: Temporary errors

- **WHEN** `send()` runs and the transport rejects, and then with the responses `500 application_error`, `503 service_unavailable`, `429 rate_limit_exceeded` and `409 concurrent_idempotent_requests`
- **THEN** each call rejects with an `EmailError` with `kind: 'temporary'`

#### Scenario: Used up limit

- **WHEN** `send()` runs with the responses `429 daily_quota_exceeded` and `429 monthly_quota_exceeded`
- **THEN** each call rejects with `kind: 'quota'`

#### Scenario: Refused account

- **WHEN** `send()` runs with the responses `401 restricted_api_key` and `403 validation_error`
- **THEN** each call rejects with `kind: 'refused'`

#### Scenario: Refused message

- **WHEN** `send()` runs with the responses `422 missing_required_field`, `400 validation_error` and `409 invalid_idempotent_request`
- **THEN** each call rejects with `kind: 'message'`

#### Scenario: Error page with no JSON

- **WHEN** `send()` runs with the response `429` and the body `<html>`
- **THEN** the call rejects with `kind: 'temporary'`

#### Scenario: Error has no private data (SEC-10.6)

- **GIVEN** Resend returns `422` with `name: 'Bad anna@example.com'`
- **WHEN** `send(message, 'email-digest/d1')` runs
- **THEN** the error message has `422`
- **AND** the error message and the log lines do not have `anna@example.com`, `re_test_0123456789` or `Привіт`

### Requirement: Email in the log

`LogEmailSender.send()` SHALL write one log line and SHALL send no request. The line SHALL have the subject and SHALL NOT have the address or the text of the email.

#### Scenario: Log line in place of an email (SEC-10.6)

- **WHEN** `LogEmailSender.send(message, 'email-digest/d1')` runs
- **THEN** the logger has 1 line with `2 new vacancies on Houndex`
- **AND** the line does not have `anna@example.com` or `Привіт`

### Requirement: Choice of the email sender

`EmailModule` SHALL give `ResendEmailSender` when `RESEND_API_KEY` has a value. Else it SHALL give `LogEmailSender`.

#### Scenario: Key turns on Resend

- **GIVEN** `RESEND_API_KEY` is `re_test_0123456789`
- **WHEN** a test module with `EmailModule` starts
- **THEN** `EMAIL_SENDER` is a `ResendEmailSender`

#### Scenario: No key gives the log

- **GIVEN** `RESEND_API_KEY` has no value
- **WHEN** a test module with `EmailModule` starts
- **THEN** `EMAIL_SENDER` is a `LogEmailSender`
