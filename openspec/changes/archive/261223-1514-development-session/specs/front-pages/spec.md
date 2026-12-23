# Delta for front-pages

Shared data of the examples (this line replaces the line about `DEMO_MODE`):

- The journey tests run the front app with the mock back app. "A signed-in customer" is a browser with the session cookie of the mock back app.

## MODIFIED Requirements

### Requirement: Guard of each protected page

Each page with the access `customer` or `admin` SHALL refuse a person with no session. Each page with the access `admin` SHALL also refuse a customer.

#### Scenario: Each protected page needs a session (SEC-01.6)

- **GIVEN** no session
- **WHEN** the test calls each page of `ROUTE_ACCESS` with the access `customer` or `admin`
- **THEN** each page redirects to `/sign-in?next=<the encoded path of the page>`

#### Scenario: Each admin page refuses a customer (SEC-01.4)

- **GIVEN** the session of the demo customer
- **WHEN** the test calls each page of `ROUTE_ACCESS` with the access `admin`
- **THEN** each page calls `notFound()`

#### Scenario: Session of the back app opens a page (journey)

- **GIVEN** a signed-in customer
- **WHEN** the customer opens `/vacancies/5`
- **THEN** the browser shows `/vacancies/5`

#### Scenario: Refused visit gets a redirect status (SEC-01.6) (journey)

- **GIVEN** no session
- **WHEN** the client sends `GET /vacancies` to the front app and follows no redirect
- **THEN** the front app returns `307` with the `Location` `/sign-in?next=%2Fvacancies`

#### Scenario: Sign-out closes the protected pages (SEC-01.6) (journey)

- **GIVEN** a signed-in customer on `/vacancies`
- **WHEN** the person clicks `Sign out`, and then goes back in the browser
- **THEN** the browser shows the sign-in page

### Requirement: Demo notice

The protected pages SHALL show the notice `Demo data: the pages do not use the server yet, and a page reload deletes your changes.` in an element with `role="note"`.

#### Scenario: Notice on a protected page

- **GIVEN** the session of the demo customer
- **WHEN** the person opens a protected page
- **THEN** the page shows the notice

### Requirement: Pages of errors keep the navigation

An error or a `notFound()` of a protected page SHALL show the error screen or the not found page below the main navigation.

#### Scenario: Protected part has its own error files

- **WHEN** the test compares the default exports of `(protected)/error.tsx` and `(protected)/not-found.tsx` with the files of `src/app/`
- **THEN** they are the same components

#### Scenario: Not found page keeps the navigation (journey)

- **GIVEN** a signed-in customer
- **WHEN** the person opens `/vacancies/abc`
- **THEN** the front app returns `404`
- **AND** the page shows `This page does not exist.` and the navigation `Main`
