# Delta for search-progress

A customer sees for each site if the search of their search requests runs, is done or did not work.

Shared data of the examples:

- The database test builds the app with `createTestApp({ verifier })` and a fake `QueueSender`. It empties the tables before each test. "User A" and "User B" are 2 `app_user` rows. `SCRAPER_SITES` is `djinni,dou`.
- "R1" is the search request of User A with the keyword `react` and no site filter. It has 1 site query on each site, and no run scraped them. User B has no search request.
- `now` is the time of the request.
- "The queue of `djinni` is open" means that `hasOpenJobs('scrape-site-djinni')` gives `true`. Each queue is closed, unless a scenario says other.

## ADDED Requirements

### Requirement: State of the search on each site

`GET /search-progress` SHALL return `200 OK` with one item for each enabled site that the active search request links of the session user use: `site`, `state`, `queriesDone` and `queriesTotal`. The state SHALL be `done` when each site query of the site is fresh. Else it SHALL be `searching` when the queue of the site has an open job. Else it SHALL be `failed`.

#### Scenario: New search runs on 2 sites

- **GIVEN** the queues of `djinni` and `dou` are open
- **WHEN** User A sends `GET /search-progress`
- **THEN** the back app returns `200 OK` with `djinni` and `dou` in this order
- **AND** each item has `state: 'searching'`, `queriesDone: 0` and `queriesTotal: 1`

#### Scenario: One of two keywords is done

- **GIVEN** R1 also has the keyword `vue`, the queue of `dou` is open, and a run scraped `react` on `dou` 1 minute ago
- **WHEN** User A sends `GET /search-progress`
- **THEN** `dou` has `state: 'searching'`, `queriesDone: 1` and `queriesTotal: 2`

#### Scenario: Fresh data is done with no new search

- **GIVEN** a run scraped `react` on `djinni` 15 hours ago, and the queue of `djinni` is open
- **WHEN** User A sends `GET /search-progress`
- **THEN** `djinni` has `state: 'done'`, `queriesDone: 1` and `queriesTotal: 1`

#### Scenario: Blocked site is failed

- **GIVEN** the query job of `djinni` ended with a block, so its site query has no `last_scraped_at`
- **WHEN** User A sends `GET /search-progress`
- **THEN** `djinni` has `state: 'failed'` and `queriesDone: 0`

#### Scenario: Old data is not done

- **GIVEN** a run scraped `react` on `dou` 17 hours ago
- **WHEN** User A sends `GET /search-progress`
- **THEN** `dou` has `state: 'failed'`

#### Scenario: Search that ends during the request is done

- **GIVEN** `hasOpenJobs('scrape-site-dou')` first sets `last_scraped_at` of the `dou` site query to `now`, and then gives `false`
- **WHEN** User A sends `GET /search-progress`
- **THEN** `dou` has `state: 'done'`

### Requirement: Site queries of the progress

The progress SHALL count each site query one time. It SHALL NOT count an ended link, a deleted search request or a disabled site.

#### Scenario: Two search requests share a site query

- **GIVEN** User A has a second search request with the keywords `react` and `vue`
- **WHEN** User A sends `GET /search-progress`
- **THEN** `djinni` has `queriesTotal: 2`

#### Scenario: Removed keyword does not count

- **GIVEN** User A changed the keyword of R1 from `react` to `vue`
- **WHEN** User A sends `GET /search-progress`
- **THEN** `djinni` has `queriesTotal: 1`

#### Scenario: Disabled site is not in the progress

- **GIVEN** `SCRAPER_SITES` is `dou`
- **WHEN** User A sends `GET /search-progress`
- **THEN** the result has only `dou`

#### Scenario: Deleted search request gives no progress

- **GIVEN** User A deleted R1
- **WHEN** User A sends `GET /search-progress`
- **THEN** the result is an empty list

### Requirement: Access to the progress

`GET /search-progress` SHALL give only the progress of the session user.

#### Scenario: Other user sees no progress of User A (SEC-01.1)

- **WHEN** User B sends `GET /search-progress`
- **THEN** the back app returns `200 OK` with an empty list

#### Scenario: Anonymous user has no progress (SEC-01.3)

- **WHEN** a client with no session sends `GET /search-progress`
- **THEN** the back app returns `401 Unauthorized`
