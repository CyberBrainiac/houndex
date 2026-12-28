# Delta for front-access

Shared data of the examples (this list replaces the list of the spec):

- `token` is a text of 43 letters. "The session cookie" is `__Host-session=<token>`.
- "The demo customer" is `{ id: 'demo-customer', name: 'Demo customer', email: 'customer@demo.example', roles: [] }`. "The demo admin" is `{ id: 'demo-admin', name: 'Demo admin', email: 'admin@demo.example', roles: ['admin'] }`. They are the sessions of the tests.
- "No session" means that `getSession()` gives `null`.
- "The development session is on" means that `NODE_ENV` is `development` and `DEV_ADMIN_TOKEN` is `token`. The tests set them with `vi.stubEnv()`.
- The tests of `getSession()` replace the global `fetch` with a mock.

## ADDED Requirements

### Requirement: Session of the back app

`getSession()` SHALL send `GET /me` to the back app with only the session cookie of the request, and SHALL give the account of the response. It SHALL give `null` for `401 Unauthorized`. It SHALL give `null` with no request when the cookie is missing or has a wrong form. It SHALL reject for each other error, after one attempt.

#### Scenario: Cookie gives the session

- **GIVEN** the request has the cookies `theme=dark` and the session cookie, and the server returns `200` with the data of the demo customer
- **WHEN** the code calls `getSession()`
- **THEN** the result has the ID, the name, the email and the roles of the demo customer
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

### Requirement: Session of a public page

`getOptionalSession()` SHALL give the result of `getSession()`, or `null` after an error. The public pages SHALL use it.

#### Scenario: Public page opens with a stopped back app

- **GIVEN** `getSession()` rejects with an `ApiError` of the code `NETWORK_ERROR`
- **WHEN** a person opens `/`
- **THEN** the page shows its heading, and the header has the link `Sign in`

### Requirement: Start of a development session

`startDevSession(formData)` SHALL set the session cookie with the value of `DEV_ADMIN_TOKEN` and redirect to the target, when the development session is on. Else it SHALL set no cookie and SHALL redirect to `/sign-in`.

#### Scenario: Development session has a safe cookie (SEC-04.6, SEC-04.11)

- **GIVEN** the development session is on
- **WHEN** the person clicks `Continue as the developer` with the target `/vacancies/5`
- **THEN** the app sets the session cookie with `httpOnly: true`, `secure: true`, `sameSite: 'lax'` and `path: '/'`
- **AND** the app redirects to `/vacancies/5`

#### Scenario: Action does nothing outside development (SEC-01.7)

- **GIVEN** `NODE_ENV` is `production` and `DEV_ADMIN_TOKEN` is `token`
- **WHEN** a client calls the action
- **THEN** the app sets no cookie
- **AND** the app redirects to `/sign-in`

#### Scenario: Action does nothing with no token (SEC-01.7)

- **GIVEN** `NODE_ENV` is `development` and `DEV_ADMIN_TOKEN` has no value
- **WHEN** a client calls the action
- **THEN** the app sets no cookie
- **AND** the app redirects to `/sign-in`

#### Scenario: Changed form field cannot open another site (SEC-03.7)

- **GIVEN** the development session is on
- **WHEN** a client calls the action with `next` `//evil.example`
- **THEN** the app redirects to `/vacancies`

## MODIFIED Requirements

### Requirement: Sign-in page

The page `/sign-in` SHALL show the heading `Sign in to Houndex`. When the development session is on, it SHALL show the button `Continue as the developer`. Else it SHALL show the text `Sign-in is not available yet.` and no button. A person with a session SHALL go to the target after the sign-in.

#### Scenario: Button of the developer

- **GIVEN** the development session is on, and no session
- **WHEN** a person opens `/sign-in?next=%2Fvacancies%2F5`
- **THEN** the page shows the heading and the button
- **AND** the hidden field `next` of the form has the value `/vacancies/5`
- **AND** the page does not have the text of `token`

#### Scenario: Sign-in is not available

- **GIVEN** `NODE_ENV` is `production` and `DEV_ADMIN_TOKEN` is `token`
- **WHEN** a person opens `/sign-in`
- **THEN** the page shows `Sign-in is not available yet.`
- **AND** the page has no button

#### Scenario: Person with a session leaves the sign-in page

- **GIVEN** the session of the demo customer
- **WHEN** the person opens `/sign-in?next=%2Fvacancies%2F5`
- **THEN** the app redirects to `/vacancies/5`

### Requirement: Sign-out

The button `Sign out` SHALL clear the React Query cache, delete the session cookie and open `/`.

#### Scenario: Sign-out deletes the session

- **WHEN** a client calls `endSession()`
- **THEN** the app deletes the cookie `__Host-session` with `secure: true` and `path: '/'`
- **AND** the app redirects to `/`

#### Scenario: Sign-out clears the loaded data

- **GIVEN** the React Query cache has data for the query key `['vacancies']`
- **WHEN** the person clicks `Sign out`
- **THEN** the cache has no data
- **AND** the app calls `endSession()` 1 time

## REMOVED Requirements

### Requirement: Demo session

Reason: a demo session has no access to the back app (DS8). "Session of the back app" replaces it.

### Requirement: Start of a demo session

Reason: the demo session goes away (DS8). "Start of a development session" replaces it.
