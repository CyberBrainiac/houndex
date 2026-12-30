# Delta for front-access

## MODIFIED Requirements

### Requirement: Sign-out

The button `Sign out` SHALL clear the React Query cache, end the session in the back app, delete the session cookie and open `/`. An error of the back app SHALL NOT stop the last two steps.

#### Scenario: Sign-out deletes the session

- **WHEN** a client calls `endSession()`
- **THEN** the app deletes the cookie `__Host-session` with `secure: true` and `path: '/'`
- **AND** the app redirects to `/`

#### Scenario: Sign-out clears the loaded data

- **GIVEN** the React Query cache has data for the query key `['vacancies']`
- **WHEN** the person clicks `Sign out`
- **THEN** the cache has no data
- **AND** the app calls `endSession()` 1 time

#### Scenario: Sign-out ends the session in the back app (SEC-04.7)

- **GIVEN** the request has the session cookie, and the server returns `204`
- **WHEN** a client calls `endSession()`
- **THEN** `fetch` gets `POST /auth/sign-out` with the header `Cookie: __Host-session=<token>`
- **AND** the app then deletes the cookie `__Host-session`

#### Scenario: Stopped back app does not stop the sign-out

- **GIVEN** the request has the session cookie, and `fetch` rejects with a `TypeError`
- **WHEN** a client calls `endSession()`
- **THEN** the app deletes the cookie `__Host-session` and redirects to `/`
- **AND** the logger gets 1 error with no value of the cookie

#### Scenario: Sign-out with no cookie sends no request

- **GIVEN** the request has no session cookie
- **WHEN** a client calls `endSession()`
- **THEN** `fetch` gets no call, and the app redirects to `/`

### Requirement: Session of the back app

`getSession()` SHALL send `GET /me` to the back app with only the session cookie of the request, and SHALL give the account of the response. It SHALL give `null` for `401 Unauthorized`. It SHALL give `null` with no request when the cookie is missing or has a wrong form. It SHALL reject for each other error, after one attempt.

#### Scenario: Cookie gives the session

- **GIVEN** the request has the cookies `theme=dark` and the session cookie, and the server returns `200` with the data of the demo customer
- **WHEN** the code calls `getSession()`
- **THEN** the result has the ID, the name, the email, the roles and `hasPassword` of the demo customer
- **AND** `fetch` gets `GET /me` with the header `Cookie: __Host-session=<token>`

#### Scenario: No cookie gives no session

- **GIVEN** the request has no session cookie
- **WHEN** the code calls `getSession()`
- **THEN** the result is `null`
- **AND** `fetch` gets no call

#### Scenario: Wrong cookie value sends no request (SEC-03.13)

- **GIVEN** the session cookie has the value `a; other=1`, then a text with a line break, then a text of 201 letters
- **WHEN** the code calls `getSession()` for each value
- **THEN** each result is `null`
- **AND** `fetch` gets no call

#### Scenario: Refused cookie gives no session (SEC-01.3)

- **GIVEN** the server returns `401` with the error code `UNAUTHORIZED`
- **WHEN** the code calls `getSession()`
- **THEN** the result is `null`

#### Scenario: Stopped back app is not a sign-out

- **GIVEN** `fetch` rejects with a `TypeError`
- **WHEN** the code calls `getSession()`
- **THEN** it rejects with an `ApiError` of the code `NETWORK_ERROR`
- **AND** `fetch` gets 1 call
