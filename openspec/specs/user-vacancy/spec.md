# user-vacancy

## Purpose

A customer gives a status to a vacancy, for example `applied` or `hr_interview`. The system keeps the current status and each change of it. A customer has access only to the vacancies that their search requests found, or that have their status.

Shared data of the examples:

- The database test builds the app with `createTestApp({ verifier })` on the test database, and empties the tables before each test. "User A" and "User B" are 2 `app_user` rows.
- User A has a search request with the keyword `react`. Its `dou` site query found the vacancy V1. No search request of User B found V1.
- The vacancy V2 exists. No search request found it.
- "The site query found V1" means: `posting_match` has a row with the site query and the posting of V1.

## Requirements

### Requirement: Set the status of a vacancy

`PUT /vacancies/:id/status` SHALL save the status of the vacancy for the session user and return `204 No Content`. It SHALL write one `user_vacancy_event` row for each change of the status.

#### Scenario: First status

- **WHEN** User A sends `PUT /vacancies/<V1>/status` with `{ "status": "viewed" }`
- **THEN** the back app returns `204 No Content`
- **AND** `user_vacancy` has 1 row (User A, V1) with `viewed`, and `user_vacancy_event` has 1 row

#### Scenario: Next status keeps the history

- **GIVEN** User A has the status `viewed` for V1
- **WHEN** User A sends the status `applied`, and then `hr_interview`
- **THEN** `user_vacancy` has 1 row with `hr_interview`
- **AND** `user_vacancy_event` has `viewed`, `applied` and `hr_interview` in this order

#### Scenario: Same status makes no event

- **GIVEN** User A has the status `applied` for V1
- **WHEN** User A sends the status `applied` 5 times at the same time
- **THEN** each response is `204 No Content`
- **AND** `user_vacancy_event` has 1 row

#### Scenario: Wrong status is refused (SEC-02.1)

- **WHEN** User A sends the status `new`, then `interview`, then `{ "status": "applied", "userId": "<User B>" }`
- **THEN** each response is `400 Bad Request` with the error code `VALIDATION_FAILED`
- **AND** `user_vacancy` has no row

#### Scenario: Anonymous user cannot set a status (SEC-01.3)

- **WHEN** a client with no session sends `PUT /vacancies/<V1>/status`
- **THEN** the back app returns `401 Unauthorized`

#### Scenario: Cross-site request cannot set a status (SEC-01.12)

- **WHEN** User A sends `PUT /vacancies/<V1>/status` with `Sec-Fetch-Site: cross-site`
- **THEN** the back app returns `403 Forbidden`

### Requirement: Access to a vacancy

A customer SHALL have access to a vacancy only with a status of this customer, or when a site query of their search requests found it. An ended link and a deleted search request SHALL also give access to the vacancies that the site query found before the end of the link. No access SHALL give `404 Not Found`.

#### Scenario: Other user has no access (SEC-01.1)

- **WHEN** User B sends the status `applied` for V1
- **THEN** the back app returns `404 Not Found` with the message `Vacancy <V1> not found`
- **AND** `user_vacancy` has no row

#### Scenario: Vacancy that no search found (SEC-01.2)

- **WHEN** User A sends the status `applied` for V2, and then for the ID 999999
- **THEN** each response is `404 Not Found`

#### Scenario: Vacancy that the site query found after the end of the link (SEC-01.1)

- **GIVEN** User A deleted the search request, and then the site query found V2 for another customer
- **WHEN** User A sends the status `applied` for V2
- **THEN** the back app returns `404 Not Found`

#### Scenario: Deleted search request keeps the access

- **GIVEN** User A deleted the search request
- **WHEN** User A sends the status `offer` for V1
- **THEN** the back app returns `204 No Content`

#### Scenario: Status keeps the access

- **GIVEN** User A has the status `applied` for V1, and `posting_match` has no row of V1 now
- **WHEN** User A sends the status `offer` for V1
- **THEN** the back app returns `204 No Content`

### Requirement: Statuses go with the account

The deletion of an account SHALL delete the statuses and the events of the customer. It SHALL NOT delete a vacancy.

#### Scenario: Deleted account has no statuses

- **GIVEN** User A has the status `applied` for V1
- **WHEN** User A sends `DELETE /me`
- **THEN** `user_vacancy` and `user_vacancy_event` have no row, and V1 exists
