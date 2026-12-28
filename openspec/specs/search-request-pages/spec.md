# search-request-pages

## Purpose

A customer sees, creates, changes and deletes the search requests. The search requests select the vacancies of the feed.

Shared data of the examples:

- "The store" is the data of the mock back app. The page reads and changes it only with requests.
- "R1" is the search request `{ id: 1, keywords: ['react', 'next.js'], excludeWords: ['senior'], minSalaryUsd: null, siteFilters: [{ site: 'djinni', name: 'exp_level', value: '2y' }] }`. The store has only R1, when a scenario gives no other data.
- "R2" is `{ id: 2, keywords: ['qa'], excludeWords: [], minSalaryUsd: 1500, siteFilters: [] }`.
- "The limit text" is `You have 2 of 2 search requests. Delete one to create another.`

## Requirements

### Requirement: List of search requests

The page `/search-requests` SHALL show the keywords, the excluded words and the minimum salary of each search request. Each item SHALL have the link `Edit` and the button `Delete`. The page SHALL show the link `Create a search request` only below the limit of 2.

#### Scenario: One search request

- **WHEN** a customer opens `/search-requests`
- **THEN** the list has 1 item with `react`, `next.js` and `senior`
- **AND** the item has the link `Edit` to `/search-requests/1`
- **AND** the page has the link `Create a search request` to `/search-requests/new`

#### Scenario: Limit of search requests

- **GIVEN** the store has R1 and R2
- **WHEN** a customer opens `/search-requests`
- **THEN** the page shows the limit text and no link `Create a search request`

#### Scenario: No search request

- **GIVEN** the store has no search request
- **WHEN** a customer opens `/search-requests`
- **THEN** the page shows `You have no search requests. Create one, and Houndex finds the vacancies for it.`
- **AND** the page has the link `Create a search request`

#### Scenario: List does not load

- **GIVEN** `listSearchRequests()` rejects one time with an `ApiError` of the code `NETWORK_ERROR`
- **WHEN** a customer opens `/search-requests` and clicks `Try again`
- **THEN** the page first shows an error block with `Cannot reach the server. Try again later.`
- **AND** the page then shows the list

### Requirement: Deletion of a search request

The button `Delete` SHALL ask `Delete this search request?` and then delete the search request.

#### Scenario: Customer deletes a search request

- **GIVEN** a customer clicked `Delete` of R1
- **WHEN** the customer clicks `Delete` in the question
- **THEN** the list does not show R1

#### Scenario: Deletion fails

- **GIVEN** `deleteSearchRequest()` rejects with an `ApiError` of the code `NETWORK_ERROR`
- **WHEN** the customer confirms the deletion of R1
- **THEN** the list still shows R1
- **AND** an alert shows `Cannot reach the server. Try again later.`

### Requirement: New search request

The page `/search-requests/new` SHALL show an empty form. The button `Save` SHALL create the search request and show the success view: the text `The search request is saved.` in a status element and the links `Open search requests` and `Open vacancies`.

#### Scenario: Customer creates a search request

- **GIVEN** the customer wrote `qa` in `Keywords` and `1500` in `Minimum salary, USD`
- **WHEN** the customer clicks `Save`
- **THEN** the store has R1 and R2
- **AND** the page shows the success view in place of the form
- **AND** the link `Open search requests` opens `/search-requests`

#### Scenario: First search request shows the happy dog

- **GIVEN** the store has no search request, and the customer wrote `qa` in `Keywords`
- **WHEN** the customer clicks `Save`
- **THEN** the success view has the picture `/illustrations/happy-dog-saved.webp`

#### Scenario: Form at the limit

- **GIVEN** the store has R1 and R2
- **WHEN** a customer opens `/search-requests/new`
- **THEN** the page shows the limit text and no form

#### Scenario: Save fails

- **GIVEN** `createSearchRequest()` rejects with an `ApiError` of the code `NETWORK_ERROR`, and the customer wrote `qa` in `Keywords`
- **WHEN** the customer clicks `Save`
- **THEN** an alert shows `Cannot reach the server. Try again later.`
- **AND** the field `Keywords` still has `qa`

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

### Requirement: Checks of the search request form

The form SHALL check each field before the save. It SHALL show the text of the error at the field and SHALL send no wrong value to the data function.

#### Scenario: Form values become a search request

- **WHEN** the test parses the keywords `React`, `react`, an empty line and `next.js`, the excluded word `Senior  dev` and an empty salary
- **THEN** the data is `{ keywords: ['React', 'next.js'], excludeWords: ['Senior dev'], minSalaryUsd: null }`

#### Scenario: No keyword

- **WHEN** the test parses a form with an empty field `Keywords`
- **THEN** the error of `keywords` is `Write one keyword or more.`

#### Scenario: Too many entries

- **WHEN** the test parses a form with 11 different keywords and 21 different excluded words
- **THEN** the error of `keywords` is `Write 10 keywords or fewer.`
- **AND** the error of `excludeWords` is `Write 20 words or fewer.`

#### Scenario: Entry is too long

- **WHEN** the test parses a form with a keyword of 61 characters
- **THEN** the error of `keywords` is `Write 60 characters or fewer on each line.`

#### Scenario: Wrong salary

- **WHEN** the test parses a form with the salary `0`, then `12.5`, then `1000001`
- **THEN** each error of `minSalaryUsd` is `Write a whole number from 1 to 1000000, or leave the field empty.`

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
