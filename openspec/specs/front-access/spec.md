# front-access

## Purpose

The front app gives each page an access level, reads the session from one function and stops a visitor who has no right to open a page. Until the authorization exists, the demo mode gives the sessions.

Shared data of the examples:

- "Demo mode is on" means that `DEMO_MODE` is `true`. "Demo mode is off" means that `DEMO_MODE` has no value. The tests set it with `vi.stubEnv()`.
- "The customer cookie" is `__Host-demo-session=customer`. "The admin cookie" is `__Host-demo-session=admin`.
- "The demo customer" is `{ id: 'demo-customer', name: 'Demo customer', email: 'customer@demo.example', roles: [] }`.
- "The demo admin" is `{ id: 'demo-admin', name: 'Demo admin', email: 'admin@demo.example', roles: ['admin'] }`.
- "No session" means that `getSession()` gives `null`.

## Requirements

### Requirement: Access level of each page

`ROUTE_ACCESS` SHALL have one row with `public`, `customer` or `admin` for each `page.tsx` of `apps/front/src/app/`, and no other row.

#### Scenario: Each page has an access level (SEC-01.3)

- **WHEN** the test compares the paths of all `page.tsx` files with the keys of `ROUTE_ACCESS`
- **THEN** the two lists are equal

### Requirement: Demo session

`getSession()` SHALL give the demo session of the cookie `__Host-demo-session` only when the demo mode is on. It SHALL give `null` in each other case.

#### Scenario: Cookie gives the demo session

- **GIVEN** the demo mode is on
- **WHEN** the code calls `getSession()` with the customer cookie, and then with the admin cookie
- **THEN** the results are the demo customer and the demo admin

#### Scenario: Demo mode off gives no session (SEC-10.2)

- **GIVEN** the demo mode is off
- **WHEN** the code calls `getSession()` with the admin cookie
- **THEN** the result is `null`

#### Scenario: Unknown cookie value gives no session (SEC-03.13)

- **GIVEN** the demo mode is on
- **WHEN** the code calls `getSession()` with the cookie value `root`, then `__proto__`, and then with no cookie
- **THEN** each result is `null`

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

The page `/sign-in` SHALL show the heading `Sign in to Houndex`. In the demo mode, it SHALL show the buttons `Continue as a demo customer` and `Continue as a demo admin`. With the demo mode off, it SHALL show the text `Sign-in is not available yet.` and no button. A person with a session SHALL go to the target after the sign-in.

#### Scenario: Demo buttons

- **GIVEN** the demo mode is on, and no session
- **WHEN** a person opens `/sign-in?next=%2Fvacancies%2F5`
- **THEN** the page shows the heading and the two buttons
- **AND** the hidden field `next` of the form has the value `/vacancies/5`

#### Scenario: Sign-in is not available

- **GIVEN** the demo mode is off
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

### Requirement: Start of a demo session

`startDemoSession(formData)` SHALL set the cookie `__Host-demo-session` for the role `customer` or `admin` and redirect to the target. It SHALL set no cookie for another role or with the demo mode off, and SHALL redirect to `/sign-in`.

#### Scenario: Demo session has a safe cookie (SEC-04.6, SEC-04.11)

- **GIVEN** the demo mode is on
- **WHEN** the person clicks `Continue as a demo customer` with the target `/vacancies/5`
- **THEN** the app sets the customer cookie with `httpOnly: true`, `secure: true`, `sameSite: 'lax'` and `path: '/'`
- **AND** the app redirects to `/vacancies/5`

#### Scenario: Unknown role starts no session (SEC-01.7)

- **GIVEN** the demo mode is on
- **WHEN** a client calls the action with the role `root`
- **THEN** the app sets no cookie
- **AND** the app redirects to `/sign-in`

#### Scenario: Action does nothing with the demo mode off (SEC-01.7)

- **GIVEN** the demo mode is off
- **WHEN** a client calls the action with the role `admin`
- **THEN** the app sets no cookie
- **AND** the app redirects to `/sign-in`

#### Scenario: Changed form field cannot open another site (SEC-03.7)

- **GIVEN** the demo mode is on
- **WHEN** a client calls the action with the role `customer` and `next` `//evil.example`
- **THEN** the app redirects to `/vacancies`

### Requirement: Sign-out

The button `Sign out` SHALL clear the React Query cache, delete the session cookie and open `/`.

#### Scenario: Sign-out deletes the session

- **WHEN** a client calls `endSession()`
- **THEN** the app deletes the cookie `__Host-demo-session` with `secure: true` and `path: '/'`
- **AND** the app redirects to `/`

#### Scenario: Sign-out clears the loaded data

- **GIVEN** the React Query cache has data for the query key `['vacancies']`
- **WHEN** the person clicks `Sign out`
- **THEN** the cache has no data
- **AND** the app calls `endSession()` 1 time
