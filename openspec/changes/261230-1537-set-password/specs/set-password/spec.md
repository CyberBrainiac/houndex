# Delta for set-password

Shared data of the examples:

- U1 is a customer with a password credential: the email `anna@example.com` and the password `correct horse battery`. U2 is another customer with a session. `new@example.com` has no account.
- "A checked flow" means: the browser started an email flow, sent the correct code and keeps the new cookie `__Host-email-code`.
- "A good password" is `new horse battery staple`. "The code answer" is `400` with the error code `CODE_REFUSED`.
- The body has `remember: true`, except where a scenario gives another value.
- The database test empties `app_user` and `email_code` before each test. A fake Pwned Passwords service knows only the password `password12345678`. The limits of the requests are off, except in the scenarios about them.

## ADDED Requirements

### Requirement: New account after a checked code

`POST /auth/set-password` with `{ password, remember }` SHALL make an account for the email of a checked flow with no customer, and SHALL start a session. It SHALL return `200` with `{ signedIn: true }`. No account SHALL exist before this request.

#### Scenario: Person gets an account

- **GIVEN** a checked flow for `new@example.com`
- **WHEN** the client sends `POST /auth/set-password` with a good password
- **THEN** the response is `200` with `{ signedIn: true }`, and it sets the cookie `__Host-session`
- **AND** `GET /me` returns the email `new@example.com`, an empty name and `hasPassword: true`

#### Scenario: New account on a shared computer

- **GIVEN** a checked flow for `new@example.com`
- **WHEN** the client sends a good password with `remember: false`
- **THEN** the response is `200`, and the cookie `__Host-session` has no `Max-Age`

#### Scenario: Account does not exist before the password

- **GIVEN** a checked flow for `new@example.com`
- **WHEN** the client sends no other request
- **THEN** `app_user` and `password_credential` have no row for `new@example.com`

#### Scenario: Request before a correct code is refused (SEC-01.3)

- **WHEN** a client sends a good password with no cookie, with the cookie of a flow with no checked code, and with the cookie from before the check
- **THEN** each response is the code answer
- **AND** `app_user` has no new row

#### Scenario: Two parallel requests make one account

- **GIVEN** a checked flow for `new@example.com`
- **WHEN** the client sends `POST /auth/set-password` 2 times at the same time
- **THEN** one response is `200`, and the other one is the code answer
- **AND** `app_user` has 1 row for `new@example.com`

#### Scenario: Email got an account in the meantime

- **GIVEN** a checked flow for `new@example.com`, and then a first Google sign-in with this email
- **WHEN** the client sends a good password
- **THEN** the response is the code answer
- **AND** `password_credential` has no row for `new@example.com`

#### Scenario: Checked flow is too old

- **GIVEN** the client sent the correct code 15 minutes and 1 second ago
- **WHEN** the client sends a good password
- **THEN** the response is the code answer

#### Scenario: Another site cannot set a password (SEC-01.12)

- **WHEN** the client sends `POST /auth/set-password` with the cookie of a checked flow and `crossSite()`
- **THEN** the response is `403`, and `app_user` has no new row

#### Scenario: Too many requests of one IP address (SEC-04.4)

- **GIVEN** one IP address sent `POST /auth/set-password` 5 times in the last 60 seconds
- **WHEN** it sends one more
- **THEN** the response is `429`

### Requirement: Password restore

`POST /auth/set-password` SHALL change the password of the customer of a checked flow. It SHALL delete all sessions of the customer, end the other email flows of the email and add one notice email. It SHALL return `200` with `{ signedIn: false }` and start no session.

#### Scenario: Customer gets a new password

- **GIVEN** a checked flow for `anna@example.com`
- **WHEN** the client sends a good password
- **THEN** the response is `200` with `{ signedIn: false }` and no cookie `__Host-session`
- **AND** a sign-in of U1 works with the good password, and not with `correct horse battery`

#### Scenario: Restore ends all sessions (SEC-04.10)

- **GIVEN** U1 has a session in 2 browsers, and a checked flow for `anna@example.com`
- **WHEN** the client sends a good password
- **THEN** `GET /me` of the 2 browsers returns `401`, and `GET /me` of U2 returns `200`

#### Scenario: Restore ends the other flows

- **GIVEN** 2 checked flows for `anna@example.com` in 2 browsers
- **WHEN** browser 1 sends a good password, and then browser 2 sends another one
- **THEN** the second response is the code answer

#### Scenario: Owner gets a notice

- **GIVEN** a checked flow for `anna@example.com`
- **WHEN** the client sends a good password
- **THEN** the queue `auth-email` has 1 job `{ kind: 'password-changed', userId: <ID of U1> }`

#### Scenario: Restore opens a closed password

- **GIVEN** `failed_count` of U1 is 100, and a checked flow for `anna@example.com`
- **WHEN** the client sends a good password, and then signs in with it
- **THEN** the sign-in returns `204`

#### Scenario: Request for a code changes nothing

- **GIVEN** the browser started an email flow for `anna@example.com`
- **WHEN** U1 signs in with `correct horse battery`
- **THEN** the response is `204`

### Requirement: Password reset

`PUT /me/password` with `{ currentPassword, newPassword }` SHALL change the password of the session user after a check of the current password. It SHALL return `204`, start a new session for this browser, delete all other sessions and add one notice email.

#### Scenario: Customer changes the password

- **GIVEN** U1 has a session in 2 browsers
- **WHEN** browser 1 sends `PUT /me/password` with the current password and a good password
- **THEN** the response is `204`, and it sets a new cookie `__Host-session`
- **AND** `GET /me` returns `200` with the new cookie, and `401` with the old cookie and in browser 2 (SEC-04.10)
- **AND** the queue `auth-email` has 1 job `password-changed`

#### Scenario: Reset keeps the choice of the session

- **GIVEN** U1 has a session with `remember: false`
- **WHEN** the client sends `PUT /me/password` with the current password and a good password
- **THEN** the new cookie `__Host-session` has no `Max-Age`

#### Scenario: Wrong current password

- **GIVEN** U1 has a session
- **WHEN** the client sends `PUT /me/password` with the current password `wrong horse battery 1`
- **THEN** the response is `400` with the error code `CURRENT_PASSWORD_WRONG`
- **AND** `failed_count` of U1 is 1, and the session stays open

#### Scenario: Correct current password during the wait

- **GIVEN** U1 has a session, and `next_try_at` of U1 is 5 minutes later
- **WHEN** the client sends `PUT /me/password` with the correct current password
- **THEN** the response is `400` with the error code `CURRENT_PASSWORD_WRONG`

#### Scenario: Customer with no password

- **GIVEN** a customer with only a Google identity has a session
- **WHEN** the client sends `PUT /me/password`
- **THEN** the response is `404`

#### Scenario: Reset with no session (SEC-01.3)

- **WHEN** a client with no session sends `PUT /me/password`
- **THEN** the response is `401`

#### Scenario: Password of another customer does not change (SEC-01.5)

- **GIVEN** U2 has a session and the password `other horse battery`
- **WHEN** U2 sends `PUT /me/password` with `{ currentPassword, newPassword, userId: <ID of U1> }`
- **THEN** the response is `400`
- **AND** the password of U1 does not change

#### Scenario: Another site cannot change the password (SEC-01.12)

- **WHEN** the client sends `PUT /me/password` with the session of U1 and `crossSite()`
- **THEN** the response is `403`

#### Scenario: Too many resets of one customer (SEC-04.4)

- **GIVEN** U1 sent `PUT /me/password` 5 times in the last 60 seconds from 5 IP addresses
- **WHEN** U1 sends one more
- **THEN** the response is `429`

### Requirement: Rules of a password

A new password SHALL have 15 to 128 characters. It SHALL NOT be in the list of Pwned Passwords. The back app SHALL send only the first 5 characters of the SHA-1 hash to this service. When the service fails, the back app SHALL accept the password.

#### Scenario: Short and long passwords are refused (SEC-04.8)

- **GIVEN** a checked flow for `new@example.com`
- **WHEN** the client sends a password of 14 characters, and then one of 129 characters
- **THEN** each response is `400` with the error code `PASSWORD_LENGTH`

#### Scenario: Person tries another password with no new code

- **GIVEN** the client sent a password of 14 characters with a checked flow
- **WHEN** the client sends a good password with the same cookie
- **THEN** the response is `200`

#### Scenario: Stolen password is refused (SEC-04.8)

- **GIVEN** a checked flow for `new@example.com`
- **WHEN** the client sends `password12345678`
- **THEN** the response is `400` with the error code `PASSWORD_STOLEN`

#### Scenario: Password stays in the back app

- **WHEN** the service checks a good password
- **THEN** the transport gets 1 request to `https://api.pwnedpasswords.com/range/<5 characters>` with the header `Add-Padding: true`
- **AND** the request does not have the password or the other characters of the hash

#### Scenario: Failed check does not stop the person

- **GIVEN** Pwned Passwords returns `503`, and in a second run gives no response in 3 seconds
- **WHEN** the client sends a good password
- **THEN** the password is accepted
- **AND** the log has 1 warning with no part of the password or its hash
