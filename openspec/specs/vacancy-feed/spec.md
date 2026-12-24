# vacancy-feed

## Purpose

A customer reads the vacancies that their search requests found: the feed with filters and pages, one vacancy with all its data, and the list of the applications. Each vacancy names the search requests, the keywords and the site filters that found it.

Shared data of the examples:

- The database test builds the app with `createTestApp({ verifier })` on the test database. `now` is 2026-12-23T10:00:00Z. The rate of 1 EUR is 1.1 USD.
- User A has the search request R1: `{ keywords: ['react', 'next.js'], excludeWords: ['senior'], minSalaryUsd: null, siteFilters: [] }`. User B has no search request.
- The vacancies are the same as in the capability `vacancy-pages`. All salaries are for a month. V1 is the newest, and V7 is the oldest. All of them are fresh. A site query of the keyword on each named site found the posting.

| ID  | Title                  | Company  | Salary        | Keyword | Status of User A | Closed | Sites       |
| --- | ---------------------- | -------- | ------------- | ------- | ---------------- | ------ | ----------- |
| V1  | React developer        | Acme     | 2000–3000 USD | react   | new              | no     | djinni, dou |
| V2  | Senior React developer | Globex   | 5000–6000 USD | react   | new              | no     | dou         |
| V3  | Next.js developer      | none     | none          | next.js | viewed           | no     | djinni      |
| V4  | Frontend developer     | Initech  | 1500 EUR      | react   | applied          | no     | happymonday |
| V5  | React intern           | Umbrella | 500–700 USD   | react   | applied          | yes    | dou         |
| V6  | Vue developer          | Hooli    | 2500 USD      | vue     | new              | no     | djinni      |
| V7  | React Native developer | Acme     | from 3000 USD | react   | not_interested   | no     | dou         |

- V1 has the salary only in its `dou` posting. V1 has the HR email `hr@acme.example`.

## Requirements

### Requirement: Feed of a customer

`GET /vacancies` SHALL return `200 OK` with `{ items, total }`: the vacancies with an active and fresh posting that fits one or more search requests of the session user. The newest publication date SHALL come first. It SHALL give a vacancy with the status `not_interested` only for the filter of that status.

#### Scenario: Feed with no filter

- **WHEN** User A sends `GET /vacancies`
- **THEN** the items are V1, V3 and V4 in this order, and `total` is 3
- **AND** V1 has `status: 'new'`, `keywords: ['react']` and 2 sources

#### Scenario: Old vacancy is not in the feed

- **GIVEN** the publication date of V3 is 15 days before `now`
- **WHEN** User A sends `GET /vacancies`
- **THEN** the items are V1 and V4

#### Scenario: Ended link gives no vacancy

- **GIVEN** User A changed the keywords of R1 to `['next.js']`
- **WHEN** User A sends `GET /vacancies`
- **THEN** the item is V3

#### Scenario: Other user does not see the feed (SEC-01.1)

- **WHEN** User B sends `GET /vacancies`
- **THEN** the back app returns `200 OK` with no items and `total: 0`

#### Scenario: Anonymous user has no feed (SEC-01.3)

- **WHEN** a client with no session sends `GET /vacancies`
- **THEN** the back app returns `401 Unauthorized`

#### Scenario: List has no private fields (SEC-02.4)

- **WHEN** User A sends `GET /vacancies`
- **THEN** no item has the key `description`, `hrEmail`, `raw`, `contentHash` or `dedupKey`

### Requirement: Filters of the feed

`GET /vacancies` SHALL apply the filters `status`, `minSalary`, `keyword` and `searchRequestId` together. A wrong value SHALL give `400 Bad Request`.

#### Scenario: Filter by the minimum salary

- **WHEN** User A sends `GET /vacancies?minSalary=1600`
- **THEN** the items are V1 and V4

#### Scenario: Filter by the keyword

- **WHEN** User A sends `GET /vacancies?keyword=Next.js`
- **THEN** the item is V3

#### Scenario: Filter by the status

- **WHEN** User A sends `GET /vacancies` with `status=applied`, then `status=not_interested`, then `status=new`
- **THEN** the items are V4, then V7, then V1

#### Scenario: Filter by the search request

- **GIVEN** User A also has the search request R2 with the keyword `vue`
- **WHEN** User A sends `GET /vacancies?searchRequestId=<R2>`
- **THEN** the item is V6

#### Scenario: Search request of another user finds nothing (SEC-01.1)

- **WHEN** User B sends `GET /vacancies?searchRequestId=<R1>`
- **THEN** the back app returns `200 OK` with `total: 0`

#### Scenario: Wrong filter is refused (SEC-03.3)

- **WHEN** User A sends `status=root`, then `minSalary=-5`, then `take=101`, then `status[not]=new`
- **THEN** each response is `400 Bad Request`

### Requirement: Pages of the lists

Each list SHALL use `take` (1–100, default 20) and `skip`, and SHALL return `total` for all pages.

#### Scenario: Second page

- **WHEN** User A sends `GET /vacancies?take=2&skip=2`
- **THEN** the item is V4, and `total` is 3

#### Scenario: Page after the last page

- **WHEN** User A sends `GET /vacancies?skip=20`
- **THEN** the list has no items, and `total` is 3

#### Scenario: Pages of the applications

- **WHEN** User A sends `GET /applications?take=1&skip=1`
- **THEN** the item is V5, and `total` is 2

### Requirement: Main posting of a vacancy

The main posting SHALL give the title, the company, the salary, the place, the description and the publication date of a vacancy. An active posting SHALL come first, then one with a salary, then the latest publication date, then the lowest ID.

#### Scenario: Posting with a salary is the main posting

- **GIVEN** V1 has an active `djinni` posting with no salary and an older active `dou` posting with a salary
- **WHEN** `toVacancy()` runs
- **THEN** the salary and the publication date come from the `dou` posting
- **AND** `sources` is `dou`, and then `djinni`

#### Scenario: Active posting comes before a closed posting

- **GIVEN** a vacancy has a closed posting with a salary and an active posting with no salary
- **WHEN** `toVacancy()` runs
- **THEN** `salary` is null, and `closed` is false

#### Scenario: Latest posting and then the lowest ID comes first

- **GIVEN** a vacancy has 3 active postings with no salary: an old one, and 2 newer ones with the same publication date
- **WHEN** `toVacancy()` runs
- **THEN** the title comes from the newer posting with the lower ID

### Requirement: Data of one vacancy

`GET /vacancies/:id` SHALL return `200 OK` with all data of a vacancy that the session user has access to, also when it is closed, old or hidden. `foundBy` SHALL name each search request, site, keyword and filter list that found it. It SHALL NOT name a search that ended before the match. No access SHALL give `404 Not Found`. The request SHALL NOT change the status.

#### Scenario: Customer reads a vacancy

- **WHEN** User A sends `GET /vacancies/<V1>`
- **THEN** the back app returns `200 OK` with the description and `hrEmail: 'hr@acme.example'`
- **AND** `foundBy` has 2 items with R1, the keyword `react` and `active: true`: one for `djinni` and one for `dou`
- **AND** `user_vacancy` has no row for V1

#### Scenario: Old search stays in foundBy

- **GIVEN** User A changed the keywords of R1 to `['next.js']`
- **WHEN** User A sends `GET /vacancies/<V1>`
- **THEN** `foundBy` has 2 items with the keyword `react` and `active: false`

#### Scenario: Search that ended before the match is not in foundBy

- **GIVEN** User A changed the keywords of R1 to `['next.js']`, and then the `djinni` site query of `react` found V3 for another customer
- **WHEN** User A sends `GET /vacancies/<V3>`
- **THEN** `foundBy` has 1 item, with the keyword `next.js`

#### Scenario: Closed vacancy has data

- **WHEN** User A sends `GET /vacancies/<V5>`
- **THEN** the back app returns `200 OK` with `closed: true`

#### Scenario: Other user cannot read a vacancy (SEC-01.1)

- **WHEN** User B sends `GET /vacancies/<V1>`
- **THEN** the back app returns `404 Not Found` with the message `Vacancy <V1> not found`

#### Scenario: Wrong ID is refused (SEC-02.1)

- **WHEN** User A sends `GET /vacancies/abc`
- **THEN** the back app returns `400 Bad Request`

### Requirement: Applications of a customer

`GET /applications` SHALL return `{ items, total }`: the vacancies of the session user with a status of an application. The newest publication date SHALL come first. A closed vacancy and a vacancy of a deleted search request SHALL stay in the list.

#### Scenario: Closed vacancy stays in the applications

- **WHEN** User A sends `GET /applications`
- **THEN** the items are V4 and V5 in this order, and `total` is 2

#### Scenario: Deleted search request keeps the applications

- **GIVEN** User A deleted R1
- **WHEN** User A sends `GET /applications`
- **THEN** the items are V4 and V5 in this order

#### Scenario: Other user sees no applications (SEC-01.1)

- **WHEN** User B sends `GET /applications`
- **THEN** the back app returns `200 OK` with `total: 0`

#### Scenario: Anonymous user has no applications (SEC-01.3)

- **WHEN** a client with no session sends `GET /applications`
- **THEN** the back app returns `401 Unauthorized`

### Requirement: Minimum salary of a search request

The minimum salary of a search request SHALL hide a vacancy only when the highest known salary of its active postings is lower than the minimum. A vacancy with no known salary SHALL stay in the feed. A salary in a currency with no rate is not known.

#### Scenario: Vacancy with no salary passes the minimum

- **GIVEN** R1 has `minSalaryUsd: 2000`
- **WHEN** User A sends `GET /vacancies`
- **THEN** the items are V1 and V3

#### Scenario: Posting with no salary does not show a vacancy that pays less

- **GIVEN** R1 has `minSalaryUsd: 4000`
- **WHEN** User A sends `GET /vacancies`
- **THEN** the item is V3

#### Scenario: Salary of a closed posting does not count

- **GIVEN** R1 has `minSalaryUsd: 4000`, and the `dou` posting of V1 is closed
- **WHEN** User A sends `GET /vacancies`
- **THEN** the items are V1 and V3

#### Scenario: Salary with no currency rate passes the minimum

- **GIVEN** R1 has `minSalaryUsd: 2000`, and the table `currency_rate` has no rate of EUR
- **WHEN** User A sends `GET /vacancies`
- **THEN** the items are V1, V3 and V4
