# search-request

## Purpose

A customer keeps up to 2 search requests: keywords, excluded words, a minimum salary and the filters of each site. The system divides each search request into site queries, links them to it, and asks the worker to scrape the ones that were not active. The links stay after an edit or a deletion, so they are the history of the search. Only the owner can read, change or delete a search request.

Shared data of the examples:

- The database test builds the app with `createTestApp({ verifier })` and a fake `QueueSender`. It empties the tables before each test. "User A" and "User B" are 2 `app_user` rows. `SCRAPER_SITES` has the 3 sites.
- The `djinni` catalog has the filter `exp_level` (`multiple: true`) with the options `2y` and `3y`, and the retired option `1y`. The `dou` catalog has the filter `exp` (`multiple: false`) with the options `1-3` and `3-5`.
- `body` is `{ keywords: ['React'], excludeWords: ['senior'], minSalaryUsd: null, siteFilters: [{ site: 'djinni', name: 'exp_level', value: '2y' }] }`.
- "R1" is the search request that User A made with `body`.

## Requirements

### Requirement: Division into site queries

`splitSearchRequest()` SHALL give one draft for each pair of site and keyword. A draft SHALL have only the filters of its site. It SHALL have no excluded word and no salary.

#### Scenario: Two keywords give six drafts

- **WHEN** `splitSearchRequest()` runs with `body` and the keywords `React` and `QA`
- **THEN** the result has 6 drafts: each of the 3 sites with each keyword
- **AND** the 2 `djinni` drafts have the filter `exp_level` `2y`, and the other drafts have no filter

### Requirement: Create a search request

`POST /search-requests` SHALL save the search request of the session user with one active link for each site query, and SHALL return `201 Created` with it. A customer SHALL have 2 search requests at most.

#### Scenario: Customer creates a search request

- **WHEN** User A sends `POST /search-requests` with `body`
- **THEN** the back app returns `201 Created`, and `data` has an `id` and the 4 fields of `body`
- **AND** `site_query` has 3 rows with the keyword `react`
- **AND** the search request has 3 active links
- **AND** the `djinni` link has `site_params` `[{ "param": "exp_level", "value": "2y" }]`

#### Scenario: New site queries get a job

- **WHEN** User A sends `POST /search-requests` with `body`
- **THEN** the fake `QueueSender` gets 3 query jobs, one for each site

#### Scenario: Failed send does not fail the request

- **GIVEN** the fake `QueueSender` rejects
- **WHEN** User A sends `POST /search-requests` with `body`
- **THEN** the back app returns `201 Created`
- **AND** the log has an error

#### Scenario: Two customers share the site queries

- **GIVEN** User A has R1, and a run scraped its 3 site queries 1 hour ago
- **WHEN** User B sends `POST /search-requests` with `body` and the keyword ` REACT`
- **THEN** `site_query` still has 3 rows
- **AND** the fake `QueueSender` gets no new job

#### Scenario: Third search request is refused

- **GIVEN** User A has 2 search requests
- **WHEN** User A sends `POST /search-requests` with the keyword `vue`
- **THEN** the back app returns `400 Bad Request` with the error code `BAD_REQUEST` and the message `You have 2 of 2 search requests. Delete one to create another.`
- **AND** `site_query` has no row with the keyword `vue`

#### Scenario: Session with no customer row creates nothing

- **GIVEN** `app_user` has no row for the session user
- **WHEN** this user sends `POST /search-requests` with `body`
- **THEN** the back app returns `401 Unauthorized`
- **AND** `site_query` has no row

#### Scenario: Parallel requests do not pass the limit

- **GIVEN** User A has R1
- **WHEN** User A sends 3 requests with `body` at the same time
- **THEN** one response is `201 Created`, and 2 responses are `400 Bad Request`

### Requirement: Checks of a search request

`POST` and `PUT` SHALL refuse a wrong body with `400 Bad Request` and the error code `VALIDATION_FAILED`, and SHALL write nothing. Before the checks, they SHALL trim the entries, collapse their spaces and remove the repeated entries.

#### Scenario: Entries are cleaned

- **WHEN** User A sends `body` with the keywords `[' React ', 'react', 'Next.js']`
- **THEN** the search request has the keywords `['React', 'Next.js']`

#### Scenario: Wrong fields are refused (SEC-02.1)

- **WHEN** User A sends `body` with no keyword, then with 11 keywords, then with a keyword of 61 characters, then with a keyword of 60 `İ` (120 characters in lower case), then with `minSalaryUsd: 0`
- **THEN** each response is `400 Bad Request` with the error code `VALIDATION_FAILED`

#### Scenario: User ID in the body is rejected (SEC-01.5)

- **WHEN** User A sends `body` with the field `userId` of User B
- **THEN** the back app returns `400 Bad Request`

#### Scenario: Wrong site filters are refused

- **WHEN** User A sends `body` with the `djinni` filter `exp_level` `9y`, then with the retired `1y`, then with the `dou` filter `exp` two times (`1-3` and `3-5`), then with a filter of `happymonday`
- **THEN** each response is `400 Bad Request` with the error code `VALIDATION_FAILED`

### Requirement: Read the search requests

`GET /search-requests` SHALL return all search requests of the session user, ordered by `id`. `GET /search-requests/:id` SHALL return one. A missing, deleted or foreign search request SHALL give `404 Not Found`. The list needs no pages: it has 2 items at most.

#### Scenario: Customer reads own search requests

- **GIVEN** User A has R1, and User B has one search request
- **WHEN** User A sends `GET /search-requests`
- **THEN** the back app returns `200 OK` with R1 only

#### Scenario: Anonymous user reads no search request (SEC-01.3)

- **WHEN** a client with no session sends `GET /search-requests`
- **THEN** the back app returns `401 Unauthorized`

#### Scenario: Other user cannot read a search request (SEC-01.1)

- **WHEN** User B sends `GET /search-requests/<R1>`
- **THEN** the back app returns `404 Not Found` with the message `Search request <R1> not found`

#### Scenario: Wrong ID is refused (SEC-02.1)

- **WHEN** User A sends `GET /search-requests/<id>` with the IDs `abc`, `0` and `2147483648`
- **THEN** each response is `400 Bad Request` with the error code `VALIDATION_FAILED`

### Requirement: Change a search request

`PUT /search-requests/:id` SHALL replace the fields. It SHALL end each link that the new fields do not need, and SHALL add the missing links. It SHALL NOT change a link that stays.

#### Scenario: New keyword keeps the history

- **GIVEN** User A has R1
- **WHEN** User A sends `PUT /search-requests/<R1>` with `body` and the keywords `['React', 'Vue']`, and then with `['Vue']`
- **THEN** R1 has 3 active links to the site queries of `vue`
- **AND** R1 has 3 links with an `ended_at` to the site queries of `react`

#### Scenario: Old keyword comes back

- **GIVEN** User A has R1, and changed its keyword to `Vue`
- **WHEN** User A sends `PUT /search-requests/<R1>` with `body`
- **THEN** R1 has 3 active links to the site queries of `react`, and 6 links with an `ended_at`

#### Scenario: Change of the salary keeps the links

- **WHEN** User A sends `PUT /search-requests/<R1>` with `body` and `minSalaryUsd: 1500`
- **THEN** R1 has the same 3 links with no `ended_at`
- **AND** the fake `QueueSender` gets no new job

#### Scenario: Other user cannot change a search request (SEC-01.8)

- **WHEN** User B sends `PUT /search-requests/<R1>` with a correct body
- **THEN** the back app returns `404 Not Found`
- **AND** R1 did not change

#### Scenario: Cross-site request cannot change a search request (SEC-01.12)

- **WHEN** User A sends `PUT /search-requests/<R1>` with `Sec-Fetch-Site: cross-site`
- **THEN** the back app returns `403 Forbidden`

### Requirement: Delete a search request

`DELETE /search-requests/:id` SHALL set `deleted_at`, end all links and return `204 No Content`. A deleted search request SHALL NOT count for the limit.

#### Scenario: Customer deletes a search request

- **WHEN** User A sends `DELETE /search-requests/<R1>`, and then `GET /search-requests`
- **THEN** the responses are `204 No Content` and an empty list
- **AND** the `search_request` row has a `deleted_at`, and its 3 links have an `ended_at`

#### Scenario: Parallel change and deletion leave no active link

- **WHEN** User A sends `PUT /search-requests/<R1>` with the keyword `Vue` and `DELETE /search-requests/<R1>` at the same time
- **THEN** the deletion returns `204 No Content`
- **AND** R1 has a `deleted_at` and no active link

#### Scenario: Site query of nobody stops

- **GIVEN** User A has R1, and no other customer uses its site queries
- **WHEN** User A deletes R1
- **THEN** `listActive('dou')` is empty

#### Scenario: Other user cannot delete a search request (SEC-01.8)

- **WHEN** User B sends `DELETE /search-requests/<R1>`
- **THEN** the back app returns `404 Not Found`
- **AND** R1 has no `deleted_at`

#### Scenario: Deletion of the account deletes the history

- **WHEN** User A sends `DELETE /me`
- **THEN** `search_request` and `search_request_site_query` have no row of User A
- **AND** `site_query` still has its rows
