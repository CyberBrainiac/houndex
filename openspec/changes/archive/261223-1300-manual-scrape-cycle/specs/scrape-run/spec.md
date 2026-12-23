# Delta for scrape-run

Shared data of the examples:

For the requirements "Manual cycle access", "Manual cycle" and "One scrape at a time":

- The database test builds the app with `createTestApp({ verifier })` on the test database, with the mock `SessionVerifier` of the capability `access-control`: "User A" (no role) and "Admin" (`admin`).
- `SCRAPER_SITES` is `djinni,dou`. `now` is 2026-12-23T12:20:30Z.
- `scrape_cycle` and the queues of the sites are empty before each test. No worker runs.

## ADDED Requirements

### Requirement: Manual cycle access

`POST /admin/scrape-cycles` SHALL need a session with the role `admin`. A refused request SHALL make no cycle and no job.

#### Scenario: Anonymous user cannot start a cycle (SEC-01.3)

- **WHEN** a client with no session sends `POST /admin/scrape-cycles`
- **THEN** the back app returns `401 Unauthorized` with the error code `UNAUTHORIZED`
- **AND** `scrape_cycle` has no row

#### Scenario: Regular user cannot start a cycle (SEC-01.4)

- **WHEN** User A sends `POST /admin/scrape-cycles`
- **THEN** the back app returns `403 Forbidden`
- **AND** `scrape_cycle` has no row

#### Scenario: Cross-site request cannot start a cycle (SEC-01.12)

- **WHEN** Admin sends `POST /admin/scrape-cycles` with `Sec-Fetch-Site: cross-site`
- **THEN** the back app returns `403 Forbidden`
- **AND** `scrape_cycle` has no row

### Requirement: Manual cycle

For an admin, `POST /admin/scrape-cycles` SHALL make a `scrape_cycle` row with the start of the current minute as its `slot` and a deadline 50 minutes later. It SHALL send one cycle job to the queue of each enabled site. It SHALL return `202 Accepted` with the ID of the cycle and the sites.

#### Scenario: Admin starts a cycle

- **WHEN** Admin sends `POST /admin/scrape-cycles` at `now`
- **THEN** the back app returns `202 Accepted`, and `data` is `{ cycleId: <id of the row>, sites: ['djinni', 'dou'] }`
- **AND** `scrape_cycle` has 1 row with `slot` 2026-12-23T12:20:00Z and `deadline_at` 2026-12-23T13:10:00Z
- **AND** `scrape-site-djinni` and `scrape-site-dou` each have one job with the data `{ kind: 'cycle', site: <site>, cycleId: <id of the row> }` and the key `cycle-<id of the row>`

#### Scenario: Second cycle in the same hour is a new cycle

- **GIVEN** `scrape_cycle` has a row with `slot` 2026-12-23T12:00:00Z, and its site jobs are `completed`
- **WHEN** Admin sends `POST /admin/scrape-cycles` at `now`
- **THEN** the back app returns `202 Accepted`
- **AND** `scrape_cycle` has 2 rows

#### Scenario: Scheduled cycle starts during a manual cycle

- **GIVEN** a manual cycle M started at 09:59:30 Kyiv time, and its `dou` job is `active`
- **WHEN** `ScrapeCycleJob` runs at 10:00:05 Kyiv time
- **THEN** `scrape_cycle` has a second row S
- **AND** `scrape-site-dou` has the job with the key `cycle-<id of M>` and a job with the key `cycle-<id of S>`

#### Scenario: No enabled site gives an empty list

- **GIVEN** `SCRAPER_SITES` is empty
- **WHEN** Admin sends `POST /admin/scrape-cycles`
- **THEN** the back app returns `202 Accepted`, and `data.sites` is an empty list

### Requirement: One scrape at a time

`POST /admin/scrape-cycles` SHALL return `409 Conflict` with the error code `SCRAPE_IN_PROGRESS` when the queue of an enabled site has an open job. It SHALL also return it when a cycle has the start of the current minute as its `slot`. A refused request SHALL make no cycle and no job.

#### Scenario: Waiting or running job refuses the start

- **GIVEN** `scrape-site-dou` has one cycle job
- **WHEN** Admin sends `POST /admin/scrape-cycles` while the job is `created`, then `active`, then `retry`
- **THEN** each response is `409 Conflict` with the error code `SCRAPE_IN_PROGRESS`
- **AND** `scrape_cycle` has no new row

#### Scenario: Query job refuses the start

- **GIVEN** `scrape-site-dou` has a query job with the state `created`
- **WHEN** Admin sends `POST /admin/scrape-cycles`
- **THEN** the back app returns `409 Conflict` with the error code `SCRAPE_IN_PROGRESS`

#### Scenario: Ended jobs do not refuse the start

- **GIVEN** `scrape-site-djinni` has a `completed` job, and `scrape-site-dou` has a `failed` job
- **WHEN** Admin sends `POST /admin/scrape-cycles`
- **THEN** the back app returns `202 Accepted`

#### Scenario: Job of a disabled site does not refuse the start

- **GIVEN** `scrape-site-happymonday` has a job with the state `created`
- **WHEN** Admin sends `POST /admin/scrape-cycles`
- **THEN** the back app returns `202 Accepted`

#### Scenario: Parallel requests start one cycle

- **WHEN** Admin sends 3 requests `POST /admin/scrape-cycles` at the same time
- **THEN** one response is `202 Accepted`, and 2 responses are `409 Conflict`
- **AND** `scrape_cycle` has 1 row, and each enabled site has one job
