# Delta for search-flow

A customer saves a search request and reads the vacancies that the scraper found for it. The parts work together: the API, the queue, the worker, the site adapters and the database.

Shared data of the examples:

- The database test runs the API (`createTestApp({ verifier })`) and the worker (`WorkerModule`) on the test database with the real queue. It empties the tables and the queues before each test. `SCRAPER_SITES` is `djinni,dou`.
- Only the sites are fake: `sitePages()` answers with the fixtures `search-last.html` of Djinni and `search-node-js.xml` of DOU, with publication dates of the last 2 days.
- "User A" and "User B" are 2 `app_user` rows with no search request.
- `body` is `{ keywords: ['node.js'], excludeWords: [], minSalaryUsd: null, siteFilters: [] }`.
- "The search is done" means that no item of `GET /search-progress` has the state `searching`.

## ADDED Requirements

### Requirement: Vacancies of a new search request

After `POST /search-requests`, the worker SHALL scrape the new site queries, and `GET /vacancies` SHALL then give the vacancies of the sites.

#### Scenario: New search request gives vacancies

- **WHEN** User A sends `POST /search-requests` with `body` and waits until the search is done
- **THEN** `GET /search-progress` gives `djinni` and `dou` with `state: 'done'`
- **AND** `GET /vacancies` gives one or more vacancies with a source of `djinni` and one or more with a source of `dou`
- **AND** each vacancy has the keyword `node.js`, a title and the status `new`

#### Scenario: Blocked site does not stop the other site

- **GIVEN** Djinni answers each request with `403`
- **WHEN** User A sends `POST /search-requests` with `body` and waits until the search is done
- **THEN** `GET /search-progress` gives `djinni` with `state: 'failed'` and `dou` with `state: 'done'`
- **AND** `GET /vacancies` gives only vacancies with a source of `dou`

#### Scenario: Status stays after a new search

- **GIVEN** User A has the vacancies of `body` and set the status `applied` on the first one
- **WHEN** User A adds the keyword `react` with `PUT /search-requests/:id` and waits until the search is done
- **THEN** `GET /vacancies?status=applied` gives this vacancy

### Requirement: Fresh data with no new search

The system SHALL send no request to a site for a site query that a run scraped in the last 16 hours. `GET /vacancies` SHALL give its saved vacancies at once.

#### Scenario: Same search request of another customer

- **GIVEN** the search of User A with `body` is done
- **WHEN** User B sends `POST /search-requests` with `body`
- **THEN** the sites get no new request, and `scrape_run` has no new row
- **AND** `GET /vacancies` of User B gives the same vacancy IDs as `GET /vacancies` of User A

#### Scenario: Only the new keyword starts a search

- **GIVEN** the search of User A with `body` is done
- **WHEN** User A sends `PUT /search-requests/:id` with the keywords `node.js` and `react`, and waits until the search is done
- **THEN** each new request to a site has the keyword `react`

#### Scenario: Old data starts a new search

- **GIVEN** the search of User A with `body` is done, and the test sets `last_scraped_at` of the site queries to 17 hours ago
- **WHEN** User B sends `POST /search-requests` with `body` and waits until the search is done
- **THEN** each site gets one or more new requests
