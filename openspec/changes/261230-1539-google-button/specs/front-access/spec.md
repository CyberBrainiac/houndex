# Delta for front-access

## MODIFIED Requirements

### Requirement: Sign-in page

The page `/sign-in` SHALL show the heading `Sign in to Houndex` and the Google button. When the development session is on, it SHALL also show the button `Continue as the developer`. A person with a session SHALL go to the target after the sign-in.

#### Scenario: Google button gets the targets

- **GIVEN** no session
- **WHEN** a person opens `/sign-in?next=%2Fvacancies%2F5`, and then `/sign-in`
- **THEN** the first page gives `GoogleButton` the target `/vacancies/5` for a customer and for a new account
- **AND** the second page gives the target `/vacancies` for a customer and `/search-requests/new` for a new account

#### Scenario: Button of the developer

- **GIVEN** the development session is on, and no session
- **WHEN** a person opens `/sign-in?next=%2Fvacancies%2F5`
- **THEN** the page shows the heading, the Google button and the button `Continue as the developer`
- **AND** the hidden field `next` of the form has the value `/vacancies/5`
- **AND** the page does not have the text of `token`

#### Scenario: Production has no button of the developer (SEC-01.7)

- **GIVEN** `NODE_ENV` is `production` and `DEV_ADMIN_TOKEN` is `token`
- **WHEN** a person opens `/sign-in`
- **THEN** the page has no button `Continue as the developer`

#### Scenario: Person with a session leaves the sign-in page

- **GIVEN** the session of the demo customer
- **WHEN** the person opens `/sign-in?next=%2Fvacancies%2F5`
- **THEN** the app redirects to `/vacancies/5`

#### Scenario: Outside address does not reach the button (SEC-03.7)

- **GIVEN** no session
- **WHEN** a person opens `/sign-in?next=%2F%2Fevil.example`
- **THEN** no target of `GoogleButton` has `evil.example`

### Requirement: Target after the sign-in

`signInTarget(next)` SHALL give `next` when it is a path of the front app. It SHALL give `/vacancies` for a missing value, for `/`, for more than one value and for an outside address. A second parameter SHALL replace `/vacancies`.

#### Scenario: Path of the app is kept

- **WHEN** the code calls `signInTarget('/vacancies?status=applied')`
- **THEN** the result is `/vacancies?status=applied`

#### Scenario: Missing target opens the vacancies

- **WHEN** the code calls `signInTarget(undefined)`, `signInTarget('/')` and `signInTarget(['/a', '/b'])`
- **THEN** each result is `/vacancies`

#### Scenario: Outside address is refused (SEC-03.7)

- **WHEN** the code calls `signInTarget('https://evil.example')`, `signInTarget('//evil.example')` and `signInTarget('/\\evil.example')`
- **THEN** each result is `/vacancies`

#### Scenario: Missing target of a new account

- **WHEN** the code calls `signInTarget(undefined, '/search-requests/new')` and `signInTarget('/vacancies/5', '/search-requests/new')`
- **THEN** the results are `/search-requests/new` and `/vacancies/5`
