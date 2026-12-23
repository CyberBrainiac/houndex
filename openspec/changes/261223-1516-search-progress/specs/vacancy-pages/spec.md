# Delta for vacancy-pages

Shared data of the examples:

For the requirement "Search progress on the feed":

- `searching` is `[{ site: 'djinni', state: 'searching', queriesDone: 1, queriesTotal: 4 }, { site: 'dou', state: 'done', queriesDone: 4, queriesTotal: 4 }]`.
- `done` is the same list with `state: 'done'` and `queriesDone: 4` for `djinni`.
- The tests use the fake timers of Vitest. The server returns an empty list for `GET /search-progress`, unless a scenario says other.

## ADDED Requirements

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

## MODIFIED Requirements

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
