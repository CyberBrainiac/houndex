# Delta for email-code

Shared data of the examples:

- `new@example.com` has no account. U1 is a customer with a password credential for `anna@example.com`. G1 is a customer with only a Google identity and the email `greta@example.com`.
- The database test empties `app_user` and `email_code` before each test. The clock of the test is `2026-12-30T10:00:00Z`. The limits of the requests are off, except in the scenarios about them.
- `AUTH_CODE_SECRET` is a text of 43 letters. Each domain has an MX record, except where a scenario gives another result.
- "The browser started a flow" means: it sent `POST /auth/email-code` for `new@example.com`, keeps the cookie `__Host-email-code`, and the job sent the email. "The correct code" is the code of this email.
- "The refused answer" is `400` with the error code `CODE_REFUSED` and the message `The code is wrong or too old. Check it or ask for a new code.`

## ADDED Requirements

### Requirement: Start of an email flow

`POST /auth/email-code` with `{ email }` SHALL save an email flow and SHALL send one job to the queue `auth-email`. It SHALL set the cookie `__Host-email-code` for 15 minutes and SHALL return `202`. The answer SHALL be the same for each email.

#### Scenario: Flow starts for a new email

- **WHEN** the client sends `POST /auth/email-code` with `New@Example.com`
- **THEN** the response is `202` with no data
- **AND** the cookie `__Host-email-code` has 43 characters, `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/` and `Max-Age=900`
- **AND** `email_code` has 1 row with `new@example.com` and no `code_hash`, and `app_user` has no new row

#### Scenario: Answer does not tell who has an account (SEC-04.12)

- **WHEN** the client sends `POST /auth/email-code` for `new@example.com`, `anna@example.com` and `greta@example.com`
- **THEN** the 3 responses have the same status, body and headers, except the cookie value, the request ID and the date
- **AND** the API sends no query of `password_credential` or `app_user`

#### Scenario: Job has no private data (SEC-10.6)

- **WHEN** the client sends `POST /auth/email-code` for `new@example.com`
- **THEN** the data of the job has only `kind` and `codeId`
- **AND** no log line has `new@example.com` or the value of the cookie

#### Scenario: Wrong email is refused (SEC-02.1)

- **WHEN** the client sends `POST /auth/email-code` with `{}`, with `{ email: 'anna' }` and with an email of 300 characters
- **THEN** each response is `400`

#### Scenario: Another site cannot start a flow (SEC-01.12)

- **WHEN** the client sends `POST /auth/email-code` with `crossSite()`
- **THEN** the response is `403`, and `email_code` has no row

#### Scenario: Too many flows of one IP address (SEC-04.4)

- **GIVEN** one IP address sent `POST /auth/email-code` 5 times in the last 60 seconds
- **WHEN** it sends one more
- **THEN** the response is `429`

#### Scenario: Codes are off

- **GIVEN** `AUTH_CODE_SECRET` has no value. In a second app, `NODE_ENV` is `production` and `RESEND_API_KEY` has no value
- **WHEN** the client sends `POST /auth/email-code` and `POST /auth/check-code` to each app
- **THEN** each response is `503` with the error code `SERVICE_UNAVAILABLE`

### Requirement: Email of an email flow

The worker SHALL choose the email by the account of the address. An address with no account SHALL get a code for a new account. An address with a password credential SHALL get a code for a new password. An address with only a Google sign-in, or of an admin, SHALL get the email `use-google` with no code. The database SHALL have only the HMAC of the code.

#### Scenario: New email gets a code for an account

- **WHEN** the job runs for the flow of `new@example.com`
- **THEN** the sender gets 1 email message to `new@example.com` with the subject `Your code for a new Houndex account` and 8 digits
- **AND** the row has `sent_at` `2026-12-30T10:00:00Z` and no `user_id`

#### Scenario: Customer gets a code for a password

- **WHEN** the job runs for a flow of `anna@example.com`
- **THEN** the subject is `Your code for a new Houndex password`
- **AND** the row has the ID of U1 as `user_id`

#### Scenario: Customer with only Google gets no code

- **WHEN** the job runs for a flow of `greta@example.com`
- **THEN** the subject is `Sign in to Houndex with Google`
- **AND** the row has no `code_hash`

#### Scenario: Admin gets no code

- **GIVEN** U1 has the role `admin`
- **WHEN** the job runs for a flow of `anna@example.com`
- **THEN** the subject is `Sign in to Houndex with Google`

#### Scenario: Database has no code (SEC-04.12)

- **WHEN** the job sent the code `12345678`
- **THEN** no column of `email_code` has `12345678`, or a SHA-256 of it with no secret
- **AND** no log line has `12345678`

#### Scenario: Retry makes a new code

- **GIVEN** the sender failed with `temporary` for the first try
- **WHEN** the job runs again
- **THEN** the sender gets an email message with another idempotency key
- **AND** `email_code` has 1 row, and only the last code is correct

#### Scenario: Old flow gets no email

- **GIVEN** the flow started 16 minutes ago
- **WHEN** the job runs
- **THEN** the sender gets no email message

#### Scenario: Domain with no mail server gets no email

- **GIVEN** the DNS has no domain `example.com`
- **WHEN** the job runs for the flow of `new@example.com`
- **THEN** the sender gets no email message, and the job does not throw

#### Scenario: DNS error does not stop the email

- **GIVEN** the DNS request fails with a time limit
- **WHEN** the job runs for the flow of `new@example.com`
- **THEN** the sender gets 1 email message

### Requirement: Limit of the codes for an address

The worker SHALL send 3 emails of an email flow in 1 hour and 10 in 24 hours to one address at most. Over the limit, it SHALL send nothing.

#### Scenario: Fourth code in an hour is not sent (SEC-04.4)

- **GIVEN** `new@example.com` got 3 codes in the last 50 minutes
- **WHEN** the client starts one more flow, and the job runs
- **THEN** the response is `202`, and the sender gets no email message

#### Scenario: Eleventh code in a day is not sent (SEC-04.4)

- **GIVEN** `new@example.com` got 10 codes in the last 24 hours, and none in the last hour
- **WHEN** the job runs for one more flow
- **THEN** the sender gets no email message

#### Scenario: Limit of one address does not stop another

- **GIVEN** `new@example.com` got 3 codes in the last hour
- **WHEN** the job runs for a flow of `anna@example.com`
- **THEN** the sender gets 1 email message

### Requirement: Check of a code

`POST /auth/check-code` with `{ code }` SHALL accept the correct code of the cookie one time, in 15 minutes and in 5 tries. It SHALL then return `204` with a new value of the cookie `__Host-email-code` for 15 minutes. Each other code SHALL get the refused answer. A correct code SHALL make no account and no session.

#### Scenario: Correct code gives a new cookie (SEC-04.9)

- **GIVEN** the browser started a flow
- **WHEN** the client sends `POST /auth/check-code` with the correct code
- **THEN** the response is `204`, and the cookie `__Host-email-code` has another value
- **AND** the row has `checked_at`, and `app_user` and `user_session` have no new row

#### Scenario: Code works one time

- **GIVEN** the client sent the correct code before
- **WHEN** the client sends it again with the new cookie, and then with the old cookie
- **THEN** each response is the refused answer

#### Scenario: Code of another browser is refused (SEC-04.12)

- **GIVEN** the browser started a flow, and browser 2 started another flow for the same email
- **WHEN** browser 2 sends the correct code of browser 1
- **THEN** the response is the refused answer

#### Scenario: Code is too old

- **GIVEN** the browser started a flow 15 minutes and 1 second ago
- **WHEN** the client sends the correct code
- **THEN** the response is the refused answer

#### Scenario: Parallel wrong codes use 5 tries (SEC-04.4)

- **GIVEN** the browser started a flow
- **WHEN** the client sends 20 wrong codes at the same time, and then the correct code
- **THEN** each response is the refused answer
- **AND** `tries` of the row is 5

#### Scenario: Fifth try can be correct

- **GIVEN** the client sent 4 wrong codes
- **WHEN** the client sends the correct code
- **THEN** the response is `204`

#### Scenario: Code with another form uses no try (SEC-02.1)

- **GIVEN** the browser started a flow
- **WHEN** the client sends `{ code: '1234567' }`, `{ code: '1234 5678' }`, `{ code: 12345678 }` and `{}`
- **THEN** each response is `400` with the error code `VALIDATION_FAILED`
- **AND** `tries` of the row is 0

#### Scenario: Request with no cookie (SEC-01.3)

- **WHEN** a client with no cookie sends `POST /auth/check-code` with `12345678`
- **THEN** the response is the refused answer

#### Scenario: Flow with no code is refused

- **GIVEN** the browser started a flow for `greta@example.com`
- **WHEN** the client sends `POST /auth/check-code` with `12345678`
- **THEN** the response is the refused answer

#### Scenario: Another site cannot send a code (SEC-01.12)

- **WHEN** the client sends `POST /auth/check-code` with the correct code and `crossSite()`
- **THEN** the response is `403`

#### Scenario: Too many codes of one IP address (SEC-04.4)

- **GIVEN** one IP address sent `POST /auth/check-code` 5 times in the last 60 seconds
- **WHEN** it sends one more
- **THEN** the response is `429`
