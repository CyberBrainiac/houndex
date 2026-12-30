# Delta for google-sign-in

Shared data of the examples:

- `GOOGLE_CLIENT_ID` is `1-test.apps.googleusercontent.com`, except where a scenario gives another value.
- "A good ID token" is signed with the key of the test. It has `iss` `https://accounts.google.com`, `aud` `GOOGLE_CLIENT_ID`, `sub` `g-1`, `email` `Anna@gmail.com`, `email_verified` `true`, `name` `Anna`, and `exp` in 1 hour. Its `nonce` is the nonce of the browser.
- "The browser has a nonce" means: it sent `POST /auth/google/nonce` and keeps the cookie `__Host-google-nonce`.
- The body has `remember: true`, except where a scenario gives another value.
- The database test empties `app_user` before each test.

## ADDED Requirements

### Requirement: Nonce of a Google sign-in

`POST /auth/google/nonce` SHALL return `200` with the client ID and a new nonce. It SHALL set the cookie `__Host-google-nonce` for 1 hour. The nonce SHALL be the SHA-256 of the cookie value in base64url.

#### Scenario: Browser gets a nonce

- **WHEN** the client sends `POST /auth/google/nonce`
- **THEN** the response is `200` with `clientId` `1-test.apps.googleusercontent.com` and a `nonce` of 43 characters
- **AND** the cookie `__Host-google-nonce` has `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/` and `Max-Age=3600`
- **AND** the body does not have the value of the cookie

#### Scenario: Each nonce is new

- **WHEN** the client sends `POST /auth/google/nonce` 2 times
- **THEN** the 2 nonces are different

#### Scenario: No client ID turns the Google sign-in off

- **GIVEN** `GOOGLE_CLIENT_ID` has no value
- **WHEN** the client sends `POST /auth/google/nonce` and `POST /auth/google` with a good ID token
- **THEN** each response is `503` with the error code `SERVICE_UNAVAILABLE`
- **AND** `app_user` has no row

### Requirement: Google sign-in

`POST /auth/google` with `{ idToken, remember }` SHALL start a session for the customer of a correct ID token. It SHALL return `200` with `{ newAccount }` and SHALL delete the cookie `__Host-google-nonce`. Each refused ID token SHALL get `401` with the message `Google sign-in did not work. Try again.` and SHALL make no account and no session.

#### Scenario: First Google sign-in makes the account

- **GIVEN** the browser has a nonce
- **WHEN** the client sends `POST /auth/google` with a good ID token
- **THEN** the response is `200` with `{ newAccount: true }`, and it sets the cookie `__Host-session`
- **AND** `GET /me` with this cookie returns the email `anna@gmail.com` and an empty name

#### Scenario: Next Google sign-in opens the same account

- **GIVEN** the person signed in with a good ID token before
- **WHEN** the client sends `POST /auth/google` with a new nonce and a new good ID token
- **THEN** the response is `200` with `{ newAccount: false }`
- **AND** `app_user` has 1 row

#### Scenario: Google sign-in on a shared computer

- **GIVEN** the browser has a nonce
- **WHEN** the client sends `POST /auth/google` with a good ID token and `remember: false`
- **THEN** the response is `200`, and the cookie `__Host-session` has no `Max-Age`

#### Scenario: Request with no nonce cookie is refused (SEC-04.14)

- **GIVEN** the browser has no cookie `__Host-google-nonce`
- **WHEN** the client sends `POST /auth/google` with a good ID token
- **THEN** the response is `401` with `Google sign-in did not work. Try again.`
- **AND** `user_session` has no row

#### Scenario: ID token of another browser is refused (SEC-04.14)

- **GIVEN** browser 1 and browser 2 have different nonces
- **WHEN** browser 2 sends the ID token of browser 1
- **THEN** the response is `401`
- **AND** `user_session` has no row

#### Scenario: Wrong body is refused (SEC-02.1)

- **WHEN** the client sends `POST /auth/google` with `{}`, with no `remember`, with an `idToken` of 5000 characters and with `{ idToken, remember: true, userId: 'x' }`
- **THEN** each response is `400`

#### Scenario: Another site cannot sign a person in (SEC-01.12)

- **WHEN** the client sends `POST /auth/google` with a good ID token and `crossSite()`
- **THEN** the response is `403`

#### Scenario: Too many tries (SEC-09.1)

- **GIVEN** the client sent `POST /auth/google` 20 times in the last 60 seconds
- **WHEN** the client sends it one more time
- **THEN** the response is `429`

### Requirement: Check of the ID token

`GoogleTokenService` SHALL accept only an ID token that Google signed for `GOOGLE_CLIENT_ID`, with a correct time, the nonce of the browser and a confirmed email. The log SHALL NOT have the ID token or the email.

#### Scenario: Wrong ID tokens are refused (SEC-04.14)

- **WHEN** the service checks 5 ID tokens: another key, `aud` `2-other.apps.googleusercontent.com`, `iss` `https://evil.example`, `exp` 1 hour ago, and `alg` `none`
- **THEN** it refuses each one with the reason `token`

#### Scenario: Wrong nonce is refused (SEC-04.14)

- **WHEN** the service checks a good ID token with another `nonce`, and one with no `nonce`
- **THEN** it refuses each one with the reason `nonce`

#### Scenario: Email that Google did not confirm is refused (SEC-04.14)

- **WHEN** the service checks a good ID token with `email_verified` `false`, and one with no `email`
- **THEN** it refuses each one with the reason `email`

#### Scenario: Log has no ID token (SEC-10.6)

- **WHEN** the service refuses an ID token with a wrong signature
- **THEN** the log has 1 line with `google token refused: token`
- **AND** no log line has the ID token or `Anna@gmail.com`

#### Scenario: Google does not answer

- **GIVEN** the request of the public keys fails
- **WHEN** the client sends `POST /auth/google` with a good ID token
- **THEN** the response is `502` with the error code `EXTERNAL_API_ERROR`
