# Delta for search-request-pages

Shared data of the examples (this list replaces the list of the spec):

- "The store" is the data of the mock back app. The page reads and changes it only with requests.
- "R1" is the search request `{ id: 1, keywords: ['react', 'next.js'], excludeWords: ['senior'], minSalaryUsd: null, siteFilters: [{ site: 'djinni', name: 'exp_level', value: '2y' }] }`. The store has only R1, when a scenario gives no other data.
- "R2" is `{ id: 2, keywords: ['qa'], excludeWords: [], minSalaryUsd: 1500, siteFilters: [] }`.
- "The limit text" is `You have 2 of 2 search requests. Delete one to create another.`

## ADDED Requirements

### Requirement: Requests of the search request pages

The search request pages SHALL read and change the search requests with the endpoints `/search-requests` and `/search-requests/:id` of the back app.

#### Scenario: Save sends the new search request

- **GIVEN** the customer opened `/search-requests/new` and wrote `NestJS` in `Keywords`, `senior` in `Excluded words` and `1500` in `Minimum salary, USD`
- **WHEN** the customer clicks `Save`
- **THEN** the app sends `POST /search-requests` with `{ keywords: ['NestJS'], excludeWords: ['senior'], minSalaryUsd: 1500, siteFilters: [] }` 1 time

#### Scenario: Back app refuses the save

- **GIVEN** the server returns `400 Bad Request` with the error code `BAD_REQUEST` and the limit text for `POST /search-requests`
- **WHEN** the customer clicks `Save` with the keyword `qa`
- **THEN** an alert shows the limit text
- **AND** the field `Keywords` still has `qa`

#### Scenario: Deletion sends one request

- **GIVEN** a customer clicked `Delete` of R1
- **WHEN** the customer clicks `Delete` in the question
- **THEN** the app sends `DELETE /search-requests/1` 1 time

#### Scenario: Search request of another customer (SEC-01.2)

- **GIVEN** the server returns `404 Not Found` with the message `Search request 7 not found` for `GET /search-requests/7`
- **WHEN** a customer opens `/search-requests/7`
- **THEN** the page shows an error block with `Search request 7 not found` and no form

## MODIFIED Requirements

### Requirement: Edit of a search request

The page `/search-requests/[id]` SHALL show the form with the values of the search request. The button `Save` SHALL save the values and show the success view. The save SHALL keep the site filters of the search request.

#### Scenario: Customer edits a search request

- **GIVEN** the customer opened `/search-requests/1` and changed `Excluded words` to `lead`
- **WHEN** the customer clicks `Save`
- **THEN** R1 has the excluded words `['lead']` and its first keywords
- **AND** the page shows the success view in place of the form

#### Scenario: Edit keeps the site filters

- **GIVEN** the customer opened `/search-requests/1` and changed `Keywords` to `vue`
- **WHEN** the customer clicks `Save`
- **THEN** the app sends `PUT /search-requests/1` with `{ keywords: ['vue'], excludeWords: ['senior'], minSalaryUsd: null, siteFilters: [{ site: 'djinni', name: 'exp_level', value: '2y' }] }`

#### Scenario: Unknown search request

- **WHEN** a customer opens `/search-requests/99`
- **THEN** the page shows an error block with `Search request 99 not found`
- **AND** the page has no form and no button `Try again`
