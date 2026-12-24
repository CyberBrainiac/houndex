# Delta for vacancy-feed

## ADDED Requirements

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

## MODIFIED Requirements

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
