# vacancy-pages

## Purpose

A customer reads the vacancies that fit the search requests, opens one vacancy, gives it a status and follows the applications.

Shared data of the examples:

- The demo store has the search request R1: `{ id: 1, keywords: ['react', 'next.js'], excludeWords: ['senior'], minSalaryUsd: null }`.
- The demo store has these vacancies. V1 is the newest, and V7 is the oldest.

| ID  | Title                  | Company  | Salary        | Keyword | Status         | Closed | Sites       |
| --- | ---------------------- | -------- | ------------- | ------- | -------------- | ------ | ----------- |
| V1  | React developer        | Acme     | 2000–3000 USD | react   | new            | no     | djinni, dou |
| V2  | Senior React developer | Globex   | 5000–6000 USD | react   | new            | no     | dou         |
| V3  | Next.js developer      | none     | none          | next.js | viewed         | no     | djinni      |
| V4  | Frontend developer     | Initech  | 1500 EUR      | react   | applied        | no     | happymonday |
| V5  | React intern           | Umbrella | 500–700 USD   | react   | applied        | yes    | dou         |
| V6  | Vue developer          | Hooli    | 2500 USD      | vue     | new            | no     | djinni      |
| V7  | React Native developer | Acme     | from 3000 USD | react   | not_interested | no     | dou         |

- The demo rate of 1 EUR is 1.1 USD.
- V1 has the ID 1, and so on. V1 is in Kyiv with remote work, has the publication time `2026-12-22T08:05:00Z` and the last check time `2026-12-22T16:00:00Z`.
- V1 has the description `We build a web app.`, an empty line and `You know React.`, and the HR email `hr@acme.example`. V3 has no HR email.
- V4 and V5 have the status `applied`. V5 is closed.

## Requirements

### Requirement: Vacancies of the feed

`listVacancies()` SHALL give the vacancies that fit one or more search requests, with the newest publication date first. It SHALL NOT give a closed vacancy. It SHALL give a vacancy with the status `not_interested` only for the filter of that status.

#### Scenario: Feed with no filter

- **WHEN** the code calls `listVacancies({ take: 20, skip: 0 })`
- **THEN** the items are V1, V3 and V4 in this order
- **AND** `total` is 3

#### Scenario: Minimum salary hides vacancies with no salary

- **WHEN** the code calls `listVacancies()` with `minSalary: 1600`
- **THEN** the items are V1 and V4

#### Scenario: Minimum salary of the search request

- **GIVEN** R1 has `minSalaryUsd: 2000`
- **WHEN** the code calls `listVacancies({ take: 20, skip: 0 })`
- **THEN** the items are V1

#### Scenario: Filter by the keyword

- **WHEN** the code calls `listVacancies()` with `keyword: 'Next.js'`
- **THEN** the items are V3

#### Scenario: Filter by the status

- **WHEN** the code calls `listVacancies()` with `status: 'applied'`, and then with `status: 'not_interested'`
- **THEN** the items are V4, and then V7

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

- **GIVEN** a customer in the demo mode on `/vacancies`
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

### Requirement: Data of one vacancy

`getVacancy(id)` SHALL give all data of a vacancy, also when it is closed or hidden. `getVacancy()` and `setVacancyStatus()` SHALL reject with an `ApiError` of the code `RESOURCE_NOT_FOUND` for an unknown ID.

#### Scenario: Closed vacancy has data

- **WHEN** the code calls `getVacancy(5)`
- **THEN** the result has the title `React intern` and `closed: true`

#### Scenario: Unknown ID is refused (SEC-01.2)

- **WHEN** the code calls `getVacancy(99)` and `setVacancyStatus(99, 'applied')`
- **THEN** each call rejects with an `ApiError` with `status: 404` and the message `Vacancy 99 not found`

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

- **GIVEN** a customer in the demo mode opened the first vacancy of the feed
- **WHEN** the customer selects `Tech interview` in `Status` and opens `Vacancies` in the navigation
- **THEN** the card of the vacancy shows `Tech interview`

### Requirement: Vacancies of the applications page

`listApplications()` SHALL give each vacancy with a status of an application: `applied`, `hr_interview`, `test_task`, `tech_interview`, `c_level_interview`, `offer` or `rejected`. The newest publication date SHALL come first. A closed vacancy and a vacancy that fits no search request SHALL stay in the list.

#### Scenario: Closed vacancy stays in the applications

- **WHEN** the code calls `listApplications()`
- **THEN** the result is V4 and V5 in this order

#### Scenario: Deleted search request keeps the applications

- **GIVEN** the store has no search request
- **WHEN** the code calls `listApplications()`
- **THEN** the result is V4 and V5 in this order

#### Scenario: Each hiring stage is an application

- **GIVEN** the store has one vacancy for each of the 10 statuses
- **WHEN** the code calls `listApplications()`
- **THEN** the result has the 7 vacancies with a status of an application
- **AND** the result has no vacancy with the status `new`, `viewed` or `not_interested`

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
