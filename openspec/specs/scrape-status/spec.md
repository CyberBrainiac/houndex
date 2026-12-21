# scrape-status

## Purpose

The admin can see in one request what each site scraper does now: the state of the latest run, the progress, the current keyword, the totals, the kind of the last error, and the state of the last cycle. A running run that stopped sending signs of life is a stale run. Every 5 minutes, the worker finds the stale runs and sends the alert `job.stale`. The status gives no error details.

Shared data of the examples:

- The `http` test builds the app with `createTestApp()` on the test database, with the mock `SessionVerifier` of the capability `access-control`: "User A" (no role) and "Admin" (`admin`).
- `SCRAPER_SITES` is `djinni,dou`. `now` is 2026-12-17T08:30:00Z.
- The cycle 12 has `started_at` 08:00:00Z and `deadline_at` 08:50:00Z.

## Requirements

### Requirement: Scrape status access

`GET /admin/scrape-status` SHALL need a session with the role `admin`. It SHALL return `401 Unauthorized` with no session and `403 Forbidden` for a user with no `admin` role.

#### Scenario: Anonymous user gets no status (SEC-01.3)

- **WHEN** a client with no session sends `GET /admin/scrape-status`
- **THEN** the back app returns `401 Unauthorized` with the error code `UNAUTHORIZED`

#### Scenario: Regular user gets no status (SEC-01.4)

- **WHEN** User A sends `GET /admin/scrape-status`
- **THEN** the back app returns `403 Forbidden`

### Requirement: Status of each site

For an admin, `GET /admin/scrape-status` SHALL return `200 OK` with the last cycle and one item for each enabled site, with the latest run of the site and the fields of change `261217-1357` `design.md` §2.

#### Scenario: Running site and idle site

- **GIVEN** the `djinni` run 40 of the cycle 12 is `running`, with `queries_done` 7, `queries_total` 12, the current site query `node.js` and `heartbeat_at` 08:29:00Z
- **AND** `dou` has no run
- **WHEN** Admin sends `GET /admin/scrape-status` at `now`
- **THEN** the back app returns `200 OK`
- **AND** `data.sites` has 2 items: `djinni` with `state: 'running'`, `queriesDone: 7`, `queriesTotal: 12`, `currentQuery: 'node.js'`, `durationSeconds` from `started_at` to `now`; and `dou` with `state: 'idle'`
- **AND** `data.cycle` has `id: 12` and `state: 'running'`

#### Scenario: Run with an old heartbeat is stale

- **GIVEN** the `djinni` run 40 is `running` with `heartbeat_at` 08:26:00Z
- **WHEN** Admin sends `GET /admin/scrape-status` at `now`
- **THEN** the `djinni` item has `state: 'stale'`

#### Scenario: Cycle after its deadline is late

- **GIVEN** the `djinni` run of the cycle 12 is `done`, and the `dou` run of the cycle 12 is `failed`
- **WHEN** Admin sends `GET /admin/scrape-status` at 08:55:00Z
- **THEN** `data.cycle.state` is `late`

#### Scenario: Cycle with each site done or blocked is done

- **GIVEN** the `djinni` run of the cycle 12 is `done`, and the `dou` run of the cycle 12 is `blocked`
- **WHEN** Admin sends `GET /admin/scrape-status` at 08:55:00Z
- **THEN** `data.cycle.state` is `done`

### Requirement: No error details in the status

The status SHALL give `errorKind` only. It SHALL NOT give the error message, a stack, SQL or a job ID.

#### Scenario: Failed run shows only the kind (SEC-05.5)

- **GIVEN** the `dou` run is `failed` with `error_kind` `network` and `error_message` `reset by peer`
- **WHEN** Admin sends `GET /admin/scrape-status`
- **THEN** the `dou` item has `errorKind: 'network'`
- **AND** the body has no `reset by peer` and no `jobId`

### Requirement: Stale check

`StaleCheckJob` SHALL run every 5 minutes in Kyiv time, and SHALL send `job.stale` through `ALERT_PORT` for each stale run. It SHALL NOT change a run.

#### Scenario: Stale run sends job.stale

- **GIVEN** the `djinni` run 40 of the cycle 12 is `running` with `heartbeat_at` 08:26:00Z, and the `dou` run 41 is `running` with `heartbeat_at` 08:29:30Z
- **WHEN** `StaleCheckJob` runs at `now`
- **THEN** the fake `ALERT_PORT` gets 1 event with `type` `job.stale`, `site` `djinni`, `cycleId` 12 and `runId` 40
- **AND** the run 40 still has `status: 'running'`

#### Scenario: Long run is stale after the expiration time

- **GIVEN** the `djinni` query run 42 is `running` with `started_at` 06:20:00Z and `heartbeat_at` 08:29:50Z
- **WHEN** `StaleCheckJob` runs at `now`
- **THEN** the fake `ALERT_PORT` gets an event with `runId` 42

#### Scenario: Stale check has its schedule

- **WHEN** the test builds the handlers of `worker.module.ts`
- **THEN** a handler has the queue `scrape-stale-check`, the schedule `*/5 * * * *` and `retryLimit: 0`
