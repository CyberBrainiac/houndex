# Delta for user-session

Shared data of the examples:

- The database test builds the app with `createTestApp()` and no mock verifier. It empties `app_user` before each test. The clock of the test is `2026-12-30T10:00:00Z`.
- U1 is a customer with no role. U2 is another customer. A1 is a customer with the role `admin`.
- `POST /test/start` is a route of a test-only controller. It calls `SessionService.start()` for a given customer. `remember` is `true`, except where a scenario gives `false`.
- "The cookie of U1" is the cookie `__Host-session` that `start()` set for U1.

## ADDED Requirements

### Requirement: Start of a session

`SessionService.start()` SHALL save a new session of the customer and SHALL set the cookie `__Host-session` with a new random token. It SHALL delete the session of the cookie that the request has. The database SHALL have only the hash of the token.

#### Scenario: Sign-in sets a safe cookie (SEC-04.6, SEC-04.11)

- **WHEN** `start()` runs for U1
- **THEN** the response has the cookie `__Host-session` with 43 characters of `A-Z a-z 0-9 _ -`
- **AND** the cookie has `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, `Max-Age=2592000` and no `Domain`

#### Scenario: Cookie of an admin is short

- **WHEN** `start()` runs for A1
- **THEN** the cookie has `Max-Age=86400`

#### Scenario: Database has no token (SEC-04.2)

- **WHEN** `start()` runs for U1
- **THEN** `user_session` has 1 row with the SHA-256 of the token
- **AND** no column of the row has the token

#### Scenario: New sign-in ends the old session of the browser (SEC-04.9)

- **GIVEN** the browser has the cookie of U1
- **WHEN** `start()` runs for U1 with this cookie
- **THEN** the response has another token
- **AND** `GET /me` with the old cookie returns `401`

#### Scenario: Unknown cookie before the sign-in is not used (SEC-04.9)

- **GIVEN** the browser has a cookie `__Host-session` with 43 letters `a`
- **WHEN** `start()` runs for U1 with this cookie
- **THEN** `GET /me` with 43 letters `a` returns `401`

### Requirement: Check of a session

The back app SHALL give the ID and the current roles of the customer for a cookie with an open session. A session of a customer SHALL end 30 days after its start, or after 7 days with no request. A session of an admin SHALL end 24 hours after its start, or after 1 hour with no request. Each other cookie SHALL give no session.

#### Scenario: Cookie opens the account

- **GIVEN** the cookie of U1
- **WHEN** the client sends `GET /me`
- **THEN** the back app returns `200` with the ID of U1

#### Scenario: Session is over after 30 days (SEC-04.13)

- **GIVEN** the session of U1 started 30 days and 1 minute ago, and its last request was 1 hour ago
- **WHEN** the client sends `GET /me`
- **THEN** the back app returns `401`

#### Scenario: Session is over after 7 days with no request (SEC-04.13)

- **GIVEN** the session of U1 started 8 days ago, and its last request was 7 days and 1 minute ago
- **WHEN** the client sends `GET /me`
- **THEN** the back app returns `401`

#### Scenario: Session of an admin has short times (SEC-04.13)

- **GIVEN** one session of A1 started 25 hours ago with a request 1 minute ago, and one session of A1 has its last request 61 minutes ago
- **WHEN** the client sends `GET /me` with each cookie
- **THEN** each response is `401`

#### Scenario: New role changes the times at once

- **GIVEN** the session of U1 started 25 hours ago, and U1 now gets the role `admin`
- **WHEN** the client sends `GET /me`
- **THEN** the back app returns `401`

#### Scenario: Request makes the session longer

- **GIVEN** the last request of the session of U1 was 6 minutes ago
- **WHEN** the client sends `GET /me`
- **THEN** `last_used_at` is `2026-12-30T10:00:00Z`

#### Scenario: Next request in 5 minutes writes nothing

- **GIVEN** the last request of the session of U1 was 4 minutes ago
- **WHEN** the client sends `GET /me`
- **THEN** `last_used_at` does not change

#### Scenario: Wrong cookie sends no query (SEC-02.1)

- **WHEN** the client sends `GET /me` with a cookie of 42 characters, of 5000 characters and with the character `!`
- **THEN** each response is `401`
- **AND** the database gets no query of `user_session`

### Requirement: Session of a shared computer

With `remember: false`, `SessionService.start()` SHALL set the cookie with no `Max-Age` and no `Expires`. This session SHALL end 12 hours after its start, or after 2 hours with no request. For an admin, the limit of 1 hour with no request stays.

#### Scenario: Cookie ends with the browser

- **WHEN** `start()` runs for U1 with `remember: false`
- **THEN** the cookie `__Host-session` has no `Max-Age` and no `Expires`
- **AND** it has `HttpOnly`, `Secure`, `SameSite=Lax` and `Path=/`

#### Scenario: Session of a shared computer has short times (SEC-04.13)

- **GIVEN** U1 has 2 sessions with `remember: false`. One started 12 hours and 1 minute ago, with a request 1 minute ago. The other one has its last request 2 hours and 1 minute ago
- **WHEN** the client sends `GET /me` with each cookie
- **THEN** each response is `401`

#### Scenario: Other session of the customer stays

- **GIVEN** U1 has a session with `remember: false` and a session with `remember: true`, and the last request of both was 3 hours ago
- **WHEN** the client sends `GET /me` with each cookie
- **THEN** the first response is `401`, and the second one is `200`

### Requirement: End of a session

`POST /auth/sign-out` SHALL delete the session of the request. `POST /auth/sign-out-all` SHALL delete all sessions of the customer. Both SHALL delete the cookie and SHALL return `204`.

#### Scenario: Copy of the cookie stops after the sign-out (SEC-04.7)

- **GIVEN** the cookie of U1
- **WHEN** the client sends `POST /auth/sign-out`
- **THEN** the response is `204`, and it deletes the cookie `__Host-session`
- **AND** `GET /me` with the old cookie returns `401`

#### Scenario: Sign-out keeps the other devices

- **GIVEN** U1 has a session in 2 browsers
- **WHEN** browser 1 sends `POST /auth/sign-out`
- **THEN** `GET /me` of browser 2 returns `200`

#### Scenario: Sign-out on all devices

- **GIVEN** U1 has a session in 2 browsers, and U2 has a session
- **WHEN** browser 1 of U1 sends `POST /auth/sign-out-all`
- **THEN** the response is `204`
- **AND** `GET /me` of the 2 browsers of U1 returns `401`, and `GET /me` of U2 returns `200`

#### Scenario: Sign-out with no session (SEC-01.3)

- **WHEN** a client with no session sends `POST /auth/sign-out` and `POST /auth/sign-out-all`
- **THEN** each response is `401`

#### Scenario: Another site cannot sign the customer out (SEC-01.12)

- **WHEN** the client sends `POST /auth/sign-out` and `POST /auth/sign-out-all` with the cookie of U1 and `crossSite()`
- **THEN** each response is `403`
- **AND** `GET /me` with the cookie of U1 returns `200`

#### Scenario: Deleted account has no session (SEC-10.2)

- **GIVEN** U1 has a session in 2 browsers
- **WHEN** browser 1 sends `DELETE /me`
- **THEN** `GET /me` of browser 2 returns `401`
- **AND** `user_session` has no row of U1

### Requirement: Old sessions are deleted

`AuthCleanupJob` SHALL run each day at 03:30 Kyiv time. It SHALL delete each session that started more than 30 days ago or had no request for 7 days.

#### Scenario: Old session is deleted and a new one stays

- **GIVEN** a session that started 31 days ago, a session with the last request 8 days ago, and a session of today
- **WHEN** the job runs
- **THEN** `user_session` has only the session of today

#### Scenario: Cleanup job has its schedule

- **WHEN** the test builds the handlers of `worker.module.ts`
- **THEN** a handler has the queue `auth-cleanup` and the schedule `30 3 * * *`
