# vacancy-pages

## Purpose

A customer reads the vacancies that fit the search requests, opens one vacancy, gives it a status and follows the applications.

Shared data of the examples:

- "The store" is the data of the mock back app. The page reads and changes it only with requests.
- The store has the search request R1: `{ id: 1, keywords: ['react', 'next.js'], excludeWords: ['senior'], minSalaryUsd: null, siteFilters: [{ site: 'djinni', name: 'exp_level', value: '2y' }] }`.
- The store has these vacancies. V1 is the newest, and V7 is the oldest. All salaries are for a month.

| ID  | Title                  | Company  | Salary        | Keyword | Status         | Closed | Sites       |
| --- | ---------------------- | -------- | ------------- | ------- | -------------- | ------ | ----------- |
| V1  | React developer        | Acme     | 2000–3000 USD | react   | new            | no     | djinni, dou |
| V2  | Senior React developer | Globex   | 5000–6000 USD | react   | new            | no     | dou         |
| V3  | Next.js developer      | none     | none          | next.js | viewed         | no     | djinni      |
| V4  | Frontend developer     | Initech  | 1500 EUR      | react   | applied        | no     | happymonday |
| V5  | React intern           | Umbrella | 500–700 USD   | react   | applied        | yes    | dou         |
| V6  | Vue developer          | Hooli    | 2500 USD      | vue     | new            | no     | djinni      |
| V7  | React Native developer | Acme     | from 3000 USD | react   | not_interested | no     | dou         |

- The rate of the mock back app is 1.1 USD for 1 EUR. The mock back app gives the feed of the capability `vacancy-feed`: with no filter, the items are V1, V3 and V4.
- V1 has the ID 1, and so on. V1 is in Kyiv with remote work, has the publication time `2026-12-22T08:05:00Z` and the last check time `2026-12-22T16:00:00Z`.
- V1 has the description `We build a web app.`, an empty line and `You know React.`, and the HR email `hr@acme.example`. V3 has no HR email.
- V4 and V5 have the status `applied`. V5 is closed.

For the requirements "Search progress on the feed" and "Empty feed":

- `searching` is `[{ site: 'djinni', state: 'searching', queriesDone: 1, queriesTotal: 4 }, { site: 'dou', state: 'done', queriesDone: 4, queriesTotal: 4 }]`.
- `done` is the same list with `state: 'done'` and `queriesDone: 4` for `djinni`.
- The tests of the progress use the fake timers of Vitest. The server returns an empty list for `GET /search-progress`, unless a scenario says other.

## Requirements

### Requirement: Filters in the address

`parseFeedFilters()` SHALL read `status`, `minSalary`, `keyword` and `page` from the query of the address. It SHALL ignore a wrong value. `feedPath()` SHALL write the filters into an address with no empty value and no `page=1`.

#### Scenario: Address gives the filters

- **WHEN** the code parses `status=applied&minSalary=2000&keyword=next.js&page=2`
- **THEN** the filters are `{ status: 'applied', minSalary: 2000, keyword: 'next.js', page: 2 }`

#### Scenario: Wrong values are ignored

- **WHEN** the code parses `status=root&minSalary=-5&keyword=&page=0`, and then `status=applied&status=new`
- **THEN** each result is `{ page: 1 }`

#### Scenario: Filters give the address

- **WHEN** the code calls `feedPath({ status: 'applied', keyword: 'c++', page: 1 })` and `feedPath({})`
- **THEN** the results are `/vacancies?status=applied&keyword=c%2B%2B` and `/vacancies`

#### Scenario: Sign-in keeps the filters (SEC-01.6)

- **GIVEN** no session
- **WHEN** a person opens `/vacancies?status=applied&page=0`
- **THEN** the app redirects to `/sign-in?next=%2Fvacancies%3Fstatus%3Dapplied`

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

### Requirement: Feed page

The page `/vacancies` SHALL show the number of the results and one card for each vacancy. It SHALL show `Loading…` before the data comes, and an error block when the data does not load.

#### Scenario: Feed shows the vacancies

- **WHEN** a customer opens `/vacancies`
- **THEN** the page first shows `Loading…`
- **AND** the page then shows `3 vacancies` and the cards of V1, V3 and V4

#### Scenario: Feed does not load

- **GIVEN** `listVacancies()` rejects one time with an `ApiError` of the code `NETWORK_ERROR`
- **WHEN** a customer opens `/vacancies` and clicks `Try again`
- **THEN** the page first shows an error block with `Cannot reach the server. Try again later.`
- **AND** the page then shows the cards

### Requirement: Vacancy card

A card SHALL show the title, the company, the salary, the place, the 2 dates and the status of the vacancy. The title SHALL link to the page of the vacancy.

#### Scenario: Card with all data

- **WHEN** the page shows the card of V1
- **THEN** the title `React developer` links to `/vacancies/1`
- **AND** the card shows `Acme`, `2000–3000 USD`, `Kyiv, remote`, `Published: 22 Dec 2026`, `Checked: 22 Dec 2026, 18:00` and `New`

#### Scenario: Card of an anonymous vacancy

- **WHEN** the page shows the card of V3
- **THEN** the card shows `Company not shown` and `Salary not shown`

### Requirement: Links to the original vacancy

A card SHALL link to the vacancy on each site. The first site SHALL have the text `Open on <site>`. The other sites SHALL come after `Also published on:`.

#### Scenario: Vacancy on 2 sites

- **WHEN** the page shows the card of V1
- **THEN** the card has the links `Open on Djinni` and `DOU` to the 2 URLs of the vacancy
- **AND** each link has `target="_blank"` and `rel="noopener noreferrer"`

#### Scenario: Unsafe URL gives no link (SEC-03.6)

- **GIVEN** a vacancy of Djinni whose only URL is `javascript:alert(1)`
- **WHEN** the page shows its card
- **THEN** the card shows `Djinni` and has no link to the site

### Requirement: Empty feed

An empty feed SHALL tell the reason and SHALL give the next step.

#### Scenario: Customer has no search request

- **GIVEN** the store has no search request
- **WHEN** a customer opens `/vacancies`
- **THEN** the page shows `You have no search requests.` and the link `Create a search request` to `/search-requests/new`

#### Scenario: Filters match no vacancy

- **WHEN** a customer opens `/vacancies?status=offer`
- **THEN** the page shows `No vacancies match the filters.` and the link `Clear the filters`

#### Scenario: Search found no vacancy

- **GIVEN** the store has R1 and no vacancy
- **WHEN** a customer opens `/vacancies`
- **THEN** the page shows `No vacancies yet. Houndex searches at 10:00 and 18:00 Kyiv time.`

#### Scenario: Search runs and found no vacancy yet

- **GIVEN** the store has R1 and no vacancy, and the server returns `searching` for `GET /search-progress`
- **WHEN** a customer opens `/vacancies`
- **THEN** the page shows `No vacancies yet.`
- **AND** the page does not show `Houndex searches at 10:00 and 18:00 Kyiv time.`

### Requirement: Pages of the feed

The feed SHALL show 20 vacancies on one page, and links to the previous page and the next page that keep the filters.

#### Scenario: Middle page has 2 links

- **GIVEN** 45 vacancies fit the filter `keyword=react`
- **WHEN** a customer opens `/vacancies?keyword=react&page=2`
- **THEN** the page shows 20 cards and `Page 2 of 3`
- **AND** `Previous page` links to `/vacancies?keyword=react`, and `Next page` links to `/vacancies?keyword=react&page=3`

#### Scenario: One page has no page links

- **WHEN** a customer opens `/vacancies`
- **THEN** the page has no link `Previous page` and no link `Next page`

#### Scenario: Page after the last page

- **WHEN** a customer opens `/vacancies?page=9`
- **THEN** the page shows `This page has no vacancies.` and the link `Open the first page` to `/vacancies`

### Requirement: Vacancy page

The page `/vacancies/[id]` SHALL show the title, the company, the salary, the place and the 2 dates. It SHALL also show the links to the sites, the description, the HR email and the link `Back to vacancies`.

#### Scenario: Page of a vacancy

- **WHEN** a customer opens `/vacancies/1`
- **THEN** the page first shows the heading `Vacancy` and `Loading…`
- **AND** the page then shows the heading `React developer`, `Acme`, `2000–3000 USD`, `Open on Djinni` and `HR contact: hr@acme.example`
- **AND** the description has 2 paragraphs

#### Scenario: Vacancy with no HR email

- **WHEN** a customer opens `/vacancies/3`
- **THEN** the page does not show `HR contact`

#### Scenario: HTML in a description stays text (SEC-03.4)

- **GIVEN** a vacancy with the description `<img src=x onerror=alert(1)>`
- **WHEN** a customer opens its page
- **THEN** the page shows the text `<img src=x onerror=alert(1)>` and has no `img` element

#### Scenario: Page of a closed vacancy

- **WHEN** a customer opens `/vacancies/5`
- **THEN** the page shows `This vacancy is closed.`

#### Scenario: Unknown vacancy (SEC-01.2)

- **WHEN** a customer opens `/vacancies/99`
- **THEN** the page shows an error block with `Vacancy 99 not found` and no button `Try again`
- **AND** the page has the link `Back to vacancies` to `/vacancies`

### Requirement: First visit of a vacancy

The page of a vacancy with the status `new` SHALL set the status `viewed`. It SHALL NOT change another status.

#### Scenario: New vacancy becomes viewed

- **WHEN** a customer opens `/vacancies/1`
- **THEN** the store has V1 with the status `viewed`

#### Scenario: Other status stays

- **WHEN** a customer opens `/vacancies/4`
- **THEN** the store has V4 with the status `applied`

### Requirement: Status control

`StatusControl` SHALL show the status of the vacancy. A change of the value SHALL save the new status at once. After an error, the control SHALL show the old status and an alert.

#### Scenario: Customer sets a status

- **GIVEN** a customer opened `/vacancies/3`
- **WHEN** the customer selects `Applied` in `Status`
- **THEN** the store has V3 with the status `applied`
- **AND** the control shows `Applied`

#### Scenario: Control has the statuses of a customer

- **WHEN** the page shows the control of V3
- **THEN** the options are `Viewed`, `Applied`, `HR interview`, `Test task`, `Tech interview`, `C level interview`, `Offer`, `Rejected` and `Not interested` in this order

#### Scenario: Status does not save

- **GIVEN** `setVacancyStatus()` rejects with an `ApiError` of the code `NETWORK_ERROR`
- **WHEN** the customer selects `Applied` in the control of V3
- **THEN** an alert shows `Cannot reach the server. Try again later.`
- **AND** the control shows `Viewed`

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

### Requirement: Applications page

The page `/applications` SHALL show the applications in one section for each status, with the number of vacancies. The order SHALL be `Offer`, `C level interview`, `Tech interview`, `Test task`, `HR interview`, `Applied` and `Rejected`. The page SHALL NOT show an empty section.

#### Scenario: Applications in sections

- **WHEN** a customer opens `/applications`
- **THEN** the page shows the section `Applied (2)` with `Frontend developer` and `React intern`
- **AND** the item `React intern` shows `Closed` and links to `/vacancies/5`
- **AND** the page has no other section

#### Scenario: Status change moves an application

- **GIVEN** a customer opened `/applications`
- **WHEN** the customer selects `HR interview` in the control of `Frontend developer`
- **THEN** the page shows `HR interview (1)` with `Frontend developer`, and then `Applied (1)`

#### Scenario: No application

- **GIVEN** the store has no vacancy
- **WHEN** a customer opens `/applications`
- **THEN** the page shows `You have no applications. Set the status "Applied" on the page of a vacancy.`
- **AND** the page has the link `Open vacancies` to `/vacancies`

#### Scenario: Applications do not load

- **GIVEN** `listApplications()` rejects one time with an `ApiError` of the code `NETWORK_ERROR`
- **WHEN** a customer opens `/applications` and clicks `Try again`
- **THEN** the page first shows an error block with `Cannot reach the server. Try again later.`
- **AND** the page then shows the section `Applied (2)`

#### Scenario: Latest hiring stage comes first

- **GIVEN** the store has one vacancy for each of the 7 statuses of an application
- **WHEN** a customer opens `/applications`
- **THEN** the sections are `Offer (1)`, `C level interview (1)`, `Tech interview (1)`, `Test task (1)`, `HR interview (1)`, `Applied (1)` and `Rejected (1)` in this order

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

`siteName(site)` of `@repo/shared` SHALL give the name of the site. For a site with no name in its list, it SHALL give the ID of the site.

#### Scenario: Known site and new site

- **WHEN** the code calls `siteName('happymonday')`, `siteName('newsite')` and `siteName('constructor')`
- **THEN** the results are `Happy Monday`, `newsite` and `constructor`

### Requirement: Search progress on the feed

The feed of a customer with a search request SHALL send `GET /search-progress` when it opens. While one or more sites have the state `searching`, it SHALL send the request again each 3 seconds. It SHALL then show the progress of each site in a status element. It SHALL load the vacancies again when the number of the done searches grows and when the last search ends.

#### Scenario: Feed shows the running search

- **GIVEN** the server returns `searching`
- **WHEN** a customer opens `/vacancies`
- **THEN** a status element shows `Houndex searches the sites now. New vacancies show here.`, `Djinni: 1 of 4 searches done` and `DOU: 4 of 4 searches done`

#### Scenario: New vacancies show with no reload

- **GIVEN** the store has R1 and no vacancy, and the server returns `searching`, and then `done`
- **AND** a customer opened `/vacancies`, and the store then got V1
- **WHEN** 3 seconds pass
- **THEN** the page shows the card of V1
- **AND** the page does not show `Houndex searches the sites now. New vacancies show here.`

#### Scenario: Requests stop after the search

- **GIVEN** the server returns `done`
- **WHEN** a customer opens `/vacancies`, and 30 seconds pass
- **THEN** the app sends `GET /search-progress` 1 time and `GET /vacancies` 1 time
- **AND** the page does not show the progress

#### Scenario: Site with a failed search

- **GIVEN** the server returns `djinni` with the state `failed` and `dou` with the state `done`
- **WHEN** a customer opens `/vacancies`
- **THEN** the page shows `The last search on Djinni did not work. Houndex searches again at 10:00 and 18:00 Kyiv time.`
- **AND** the page shows the cards of V1, V3 and V4

#### Scenario: Progress does not load

- **GIVEN** `GET /search-progress` fails with `500 Internal Server Error`
- **WHEN** a customer opens `/vacancies`
- **THEN** the page shows the cards of V1, V3 and V4 and no error block

#### Scenario: Customer with no search request sends no progress request

- **GIVEN** the store has no search request
- **WHEN** a customer opens `/vacancies`
- **THEN** the app sends no `GET /search-progress`
