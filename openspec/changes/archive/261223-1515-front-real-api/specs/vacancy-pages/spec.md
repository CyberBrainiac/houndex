# Delta for vacancy-pages

Shared data of the examples (this text replaces the first 2 lines and the line about the rate; the table and the other lines stay):

- "The store" is the data of the mock back app. The page reads and changes it only with requests.
- The store has the search request R1: `{ id: 1, keywords: ['react', 'next.js'], excludeWords: ['senior'], minSalaryUsd: null, siteFilters: [{ site: 'djinni', name: 'exp_level', value: '2y' }] }`.
- The store has these vacancies. V1 is the newest, and V7 is the oldest. All salaries are for a month.
- The rate of the mock back app is 1.1 USD for 1 EUR. The mock back app gives the feed of the capability `vacancy-feed`: with no filter, the items are V1, V3 and V4.

## ADDED Requirements

### Requirement: Requests of the vacancy pages

The pages `/vacancies`, `/vacancies/[id]` and `/applications` SHALL read and change the vacancies with the endpoints of the back app.

#### Scenario: Feed sends the filters

- **WHEN** a customer opens `/vacancies?status=applied&minSalary=2000&keyword=next.js&page=2`
- **THEN** the app sends `GET /vacancies` with the query `take=20`, `skip=20`, `status=applied`, `minSalary=2000` and `keyword=next.js`

#### Scenario: Feed with no filter sends only the page

- **WHEN** a customer opens `/vacancies`
- **THEN** the app sends `GET /vacancies` with only `take=20` and `skip=0` in the query

#### Scenario: Status goes to the back app

- **GIVEN** a customer opened `/vacancies/3`
- **WHEN** the customer selects `Applied` in `Status`
- **THEN** the app sends `PUT /vacancies/3/status` with `{ status: 'applied' }` 1 time

#### Scenario: All pages of the applications

- **GIVEN** the store has 150 vacancies with the status `applied`
- **WHEN** a customer opens `/applications`
- **THEN** the app sends `GET /applications?take=100&skip=0`, and then `GET /applications?take=100&skip=100`
- **AND** the page shows the section `Applied (150)`

#### Scenario: Vacancy of another customer (SEC-01.2)

- **GIVEN** the server returns `404 Not Found` with the message `Vacancy 8 not found` for `GET /vacancies/8`
- **WHEN** a customer opens `/vacancies/8`
- **THEN** the page shows an error block with `Vacancy 8 not found` and no button `Try again`

### Requirement: Salary text

`salaryText()` SHALL give the amounts, the currency and the period of a salary. A salary for a month SHALL have no period in the text.

#### Scenario: Salary with a period

- **WHEN** the code calls `salaryText()` with `40 USD` for an hour, `60000–80000 EUR` for a year, and `2000–3000 USD` for a month
- **THEN** the results are `40 USD per hour`, `60000–80000 EUR per year` and `2000–3000 USD`

#### Scenario: Salary with one limit

- **WHEN** the code calls `salaryText()` with a minimum of 3000 USD for a month, a maximum of 50 USD for an hour, and `null`
- **THEN** the results are `from 3000 USD`, `up to 50 USD per hour` and `Salary not shown`

### Requirement: Name of a site

`siteName(site)` SHALL give the name of the site. For a site with no name in the front app, it SHALL give the ID of the site.

#### Scenario: Known site and new site

- **WHEN** the code calls `siteName('happymonday')`, `siteName('newsite')` and `siteName('constructor')`
- **THEN** the results are `Happy Monday`, `newsite` and `constructor`

## MODIFIED Requirements

### Requirement: Filter form

The feed SHALL show a form with the fields `Status`, `Minimum salary, USD` and `Keyword`. The button `Apply filters` SHALL open `/vacancies` with the values and with no page number.

#### Scenario: Form shows the filters of the address

- **GIVEN** the filters are `{ status: 'applied', minSalary: 2000, page: 2 }`
- **WHEN** the page shows the form
- **THEN** `Status` has the value `applied` and `Minimum salary, USD` has the value `2000`
- **AND** `Keyword` has the options `All`, `react` and `next.js`
- **AND** the link `Clear the filters` opens `/vacancies`

#### Scenario: Customer applies a filter (journey)

- **GIVEN** a signed-in customer on `/vacancies`
- **WHEN** the customer selects `Applied` in `Status`, clicks `Apply filters`, and then goes back in the browser
- **THEN** the address has `status=applied`, and then no filter
- **AND** `Status` shows `Applied`, and then `All`

#### Scenario: Filter has all statuses

- **WHEN** a customer opens `/vacancies`
- **THEN** the options of `Status` are `All`, `New`, `Viewed`, `Applied`, `HR interview`, `Test task`, `Tech interview`, `C level interview`, `Offer`, `Rejected` and `Not interested` in this order

### Requirement: Button that hides a vacancy

Each card of the feed SHALL have the button `Not interested`, except a card with that status. The button SHALL set the status `not_interested`, and the card SHALL go away from the feed.

#### Scenario: Customer hides a vacancy

- **GIVEN** the feed shows V1, V3 and V4
- **WHEN** the customer clicks `Not interested` on the card of V1
- **THEN** the feed shows `2 vacancies` and the cards of V3 and V4

#### Scenario: Hidden vacancy has no button

- **WHEN** a customer opens `/vacancies?status=not_interested`
- **THEN** the card of V7 has no button `Not interested`

#### Scenario: Status of the page shows in the feed (journey)

- **GIVEN** a signed-in customer opened the first vacancy of the feed
- **WHEN** the customer selects `Tech interview` in `Status` and opens `Vacancies` in the navigation
- **THEN** the card of the vacancy shows `Tech interview`

## REMOVED Requirements

### Requirement: Vacancies of the feed

Reason: the back app selects the vacancies ("Feed of a customer" and "Filters of the feed" of the capability `vacancy-feed`).

### Requirement: Data of one vacancy

Reason: the back app gives the data and refuses an unknown ID ("Data of one vacancy" of the capability `vacancy-feed`).

### Requirement: Vacancies of the applications page

Reason: the back app selects the applications ("Applications of a customer" of the capability `vacancy-feed`).
