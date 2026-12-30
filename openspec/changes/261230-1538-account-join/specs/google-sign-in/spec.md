# Delta for google-sign-in

Shared data of the examples:

- U1 is a customer with a password credential for `anna@example.com`. U3 is a customer with a password credential for `anna@gmail.com`.

## ADDED Requirements

### Requirement: Mailbox of Google

`POST /auth/google` SHALL join a password account only when the email ends with `@gmail.com` or the ID token has the claim `hd`. Else it SHALL return `409` with the error code `PASSWORD_ACCOUNT`, and SHALL make no account and no session.

#### Scenario: Gmail address opens the password account

- **GIVEN** the browser has a nonce
- **WHEN** the client sends a good ID token with the email `anna@gmail.com` and no `hd`
- **THEN** the response is `200` with `{ newAccount: false }`
- **AND** `GET /me` returns the ID of U3

#### Scenario: Company mailbox opens the password account

- **GIVEN** the browser has a nonce
- **WHEN** the client sends a good ID token with the email `anna@example.com` and `hd` `example.com`
- **THEN** the response is `200`, and `GET /me` returns the ID of U1

#### Scenario: Other mailbox needs the password (SEC-04.14)

- **GIVEN** the browser has a nonce
- **WHEN** the client sends a good ID token with the email `anna@example.com` and no `hd`
- **THEN** the response is `409` with `This email has an account with a password. Sign in with the password.`
- **AND** `app_user` has no new row, and `user_session` has no row

#### Scenario: Similar domain is not Gmail (SEC-04.14)

- **GIVEN** a customer with a password credential for `anna@notgmail.com`, and the browser has a nonce
- **WHEN** the client sends a good ID token with the email `anna@notgmail.com` and no `hd`
- **THEN** the response is `409`
