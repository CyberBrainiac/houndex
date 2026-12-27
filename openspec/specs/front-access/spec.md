# front-access

## Purpose

The front app gives each page an access level, reads the session from one function and stops a visitor who has no right to open a page. The back app checks the session. Until the real sign-in exists, only a developer can start a session, in development.

Shared data of the examples:

- `token` is a text of 43 letters. "The session cookie" is `__Host-session=<token>`.
- "The demo customer" is `{ id: 'demo-customer', name: 'Demo customer', email: 'customer@demo.example', roles: [] }`. "The demo admin" is `{ id: 'demo-admin', name: 'Demo admin', email: 'admin@demo.example', roles: ['admin'] }`. They are the sessions of the tests.
- "No session" means that `getSession()` gives `null`.
- "The development session is on" means that `NODE_ENV` is `development` and `DEV_ADMIN_TOKEN` is `token`. The tests set them with `vi.stubEnv()`.
- The tests of `getSession()` replace the global `fetch` with a mock.
- For the requirement "Client IP address of the session request": the request has a correct session cookie, and the server returns `200` with the data of the demo customer.

## Requirements

### Requirement: Access level of each page

`ROUTE_ACCESS` SHALL have one row with `public`, `customer` or `admin` for each `page.tsx` of `apps/front/src/app/`, and no other row.

#### Scenario: Each page has an access level (SEC-01.3)

- **WHEN** the test compares the paths of all `page.tsx` files with the keys of `ROUTE_ACCESS`
- **THEN** the two lists are equal

### Requirement: Protected page guard

`requireSession(path)` SHALL give the session. With no session, it SHALL redirect to `/sign-in` with the path in the query parameter `next`.

#### Scenario: No session opens the sign-in page (SEC-01.6)

- **GIVEN** no session
- **WHEN** a page calls `requireSession('/vacancies?status=applied')`
- **THEN** the app redirects to `/sign-in?next=%2Fvacancies%3Fstatus%3Dapplied`

#### Scenario: Session passes the guard

- **GIVEN** the session of the demo customer
- **WHEN** a page calls `requireSession('/vacancies')`
- **THEN** the result is the demo customer

### Requirement: Admin page guard

`requireAdmin(path)` SHALL give the session of an admin. It SHALL show the not found page for a session with no role `admin`. With no session, it SHALL do the same as `requireSession(path)`.

#### Scenario: Customer cannot open an admin page (SEC-01.4)

- **GIVEN** the session of the demo customer
- **WHEN** a page calls `requireAdmin('/admin/scrape-status')`
- **THEN** the page calls `notFound()`

#### Scenario: Admin opens an admin page (SEC-01.4)

- **GIVEN** the session of the demo admin
- **WHEN** a page calls `requireAdmin('/admin/scrape-status')`
- **THEN** the result is the demo admin

#### Scenario: Admin page with no session (SEC-01.6)

- **GIVEN** no session
- **WHEN** a page calls `requireAdmin('/admin/scrape-status')`
- **THEN** the app redirects to `/sign-in?next=%2Fadmin%2Fscrape-status`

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

### Requirement: Target after the sign-in

`signInTarget(next)` SHALL give `next` when it is a path of the front app. It SHALL give `/vacancies` for a missing value, for `/`, for more than one value and for an outside address.

#### Scenario: Path of the app is kept

- **WHEN** the code calls `signInTarget('/vacancies?status=applied')`
- **THEN** the result is `/vacancies?status=applied`

#### Scenario: Missing target opens the vacancies

- **WHEN** the code calls `signInTarget(undefined)`, `signInTarget('/')` and `signInTarget(['/a', '/b'])`
- **THEN** each result is `/vacancies`

#### Scenario: Outside address is refused (SEC-03.7)

- **WHEN** the code calls `signInTarget('https://evil.example')`, `signInTarget('//evil.example')` and `signInTarget('/\\evil.example')`
- **THEN** each result is `/vacancies`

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

### Requirement: Client IP address of the session request

`getSession()` SHALL send the header `X-Forwarded-For` of the page request with `GET /me`, when its value is exactly one IPv4 or IPv6 address. Else it SHALL send no `X-Forwarded-For`.

#### Scenario: Session request has the client IP address (SEC-09.8)

- **GIVEN** the page request has the header `X-Forwarded-For: 203.0.113.7`
- **WHEN** the code calls `getSession()`
- **THEN** `fetch` gets `GET /me` with the header `X-Forwarded-For: 203.0.113.7`

#### Scenario: List of addresses is not sent (SEC-09.8)

- **GIVEN** the page request has the header `X-Forwarded-For: 198.51.100.1, 203.0.113.7`
- **WHEN** the code calls `getSession()`
- **THEN** `fetch` gets `GET /me` with no header `X-Forwarded-For`

#### Scenario: Missing address is not sent

- **GIVEN** the page request has no header `X-Forwarded-For`
- **WHEN** the code calls `getSession()`
- **THEN** `fetch` gets `GET /me` with no header `X-Forwarded-For`
