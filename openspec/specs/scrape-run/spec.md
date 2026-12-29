# scrape-run

## Purpose

The worker starts a scrape cycle at 10:00 and 18:00 Kyiv time and runs one site job for each enabled site. The admin can also start a manual cycle, one scrape at a time. A site job runs the active site queries of its site one after another and writes a checkpoint after each one, so a retry continues from the first site query that is not done. A query job runs one new site query at once. Each run writes its progress, heartbeat and end state.

Shared data of the examples:

- A fake `SiteQueryRunner` returns `{ outcome: 'done', totals: { pages: 1, requests: 2, found: 3, newCount: 1 } }` unless a scenario says other.
- `site_query` has the pinned `dou` rows 1, 2 and 3 (change `261217-1324`).
- A database test runs a handler with a fake pg-boss job: `{ id, data, signal }`. It reads the sent jobs from the queues of the test database.
- Kyiv time is UTC + 2 hours in December.

For the requirements "Manual cycle access", "Manual cycle" and "One scrape at a time":

- The database test builds the app with `createTestApp({ verifier })` on the test database, with the mock `SessionVerifier` of the capability `access-control`: "User A" (no role) and "Admin" (`admin`).
- `SCRAPER_SITES` is `djinni,dou`. `now` is 2026-12-23T12:20:30Z.
- `scrape_cycle` and the queues of the sites are empty before each test. No worker runs.

## Requirements

### Requirement: Cycle start

`ScrapeCycleJob` SHALL run at 10:00 and 18:00 Kyiv time. It SHALL keep one `scrape_cycle` row for each hour, with a deadline 50 minutes after the start of the hour. It SHALL send one cycle job to the queue of each enabled site.

#### Scenario: Cycle job has the Kyiv schedule

- **WHEN** the test reads `ScrapeCycleJob`
- **THEN** its queue is `scrape-cycle` and its schedule is `0 10,18 * * *`

#### Scenario: Cycle sends one job for each enabled site

- **GIVEN** `SCRAPER_SITES` is `djinni,dou`
- **AND** the time is 2026-12-17 10:00:05 Kyiv time
- **WHEN** `ScrapeCycleJob` runs
- **THEN** `scrape_cycle` has a row with `slot` 2026-12-17T08:00:00Z and `deadline_at` 2026-12-17T08:50:00Z
- **AND** `scrape-site-djinni` and `scrape-site-dou` each have one job with the data `{ kind: 'cycle', site: <site>, cycleId: <id of the row> }` and the key `cycle-<id of the row>`
- **AND** `scrape-site-happymonday` has no job

#### Scenario: Retry of the cycle job reuses the cycle

- **GIVEN** `ScrapeCycleJob` ran at 10:00:05 Kyiv time
- **WHEN** `ScrapeCycleJob` runs again at 10:01:05 Kyiv time
- **THEN** `scrape_cycle` has 1 row
- **AND** each site queue has one job with the key `cycle-<id of the row>`

### Requirement: Site queues

The worker SHALL have one queue for each enabled site, named `scrape-site-<site>`, with the options of `design.md` SR4. A disabled site SHALL get no worker.

#### Scenario: Enabled sites get their queues

- **GIVEN** `SCRAPER_SITES` is `djinni,dou,happymonday`
- **WHEN** the test builds the handlers of `worker.module.ts`
- **THEN** the handlers have the queues `scrape-site-djinni`, `scrape-site-dou`, `scrape-site-happymonday`
- **AND** each has `policy: 'stately'`, `retryLimit: 2`, `retryDelay: 120`, `expireInSeconds: 7200` and `heartbeatSeconds: 60`

#### Scenario: Disabled site gets no queue

- **GIVEN** `SCRAPER_SITES` is `dou`
- **WHEN** the test builds the handlers of `worker.module.ts`
- **THEN** the only site queue is `scrape-site-dou`

### Requirement: Run progress and checkpoint

A cycle job of a site SHALL run each active site query of the site that no run of the same site and cycle has done, in the order of `id`. After each site query, it SHALL write the checkpoint in one transaction: the `scrape_run_query` row, the progress and totals of the run, and `last_scraped_at` of the site query. When the runner has `prepare()`, `found` and `new_count` of the run SHALL be the totals of `prepare()` only. Before it starts, it SHALL set each `running` run of the same site and cycle to `interrupted`.

#### Scenario: Cycle job runs each active site query

- **GIVEN** the cycle C exists
- **WHEN** the cycle job of `dou` for C runs
- **THEN** the runner gets the site queries 1, 2 and 3, in this order
- **AND** `scrape_run_query` has 3 rows with `status: 'done'`
- **AND** the run has `status: 'done'`, `queries_total: 3`, `queries_done: 3`, `pages: 3`, `requests: 6`, `found: 9`, `new_count: 3` and a `finished_at`
- **AND** each of the 3 site queries has a `last_scraped_at`

#### Scenario: Runner prepare runs once for each run

- **GIVEN** the runner has a `prepare()` that returns `{ outcome: 'done', totals: { pages: 4, requests: 4, found: 40, newCount: 5 } }`
- **WHEN** the cycle job of `dou` for C runs
- **THEN** `prepare()` is called one time, before the runner gets the site query 1
- **AND** the run has `pages: 7`, `requests: 10`, `found: 40` and `new_count: 5` at the end
- **AND** each `scrape_run_query` row has `found: 3` and `new_count: 1`

#### Scenario: Retry skips the done site queries

- **GIVEN** a run R1 of `dou` for the cycle C has `status: 'running'` and `done` rows for the site queries 1 and 2
- **WHEN** the cycle job of `dou` for C runs again
- **THEN** R1 has `status: 'interrupted'` and a `finished_at`
- **AND** the runner gets the site query 3 only
- **AND** the new run has `queries_total: 3` and `queries_done: 3` at the end

### Requirement: Run end states

A run SHALL end with `blocked` when the runner returns `blocked`, and the job SHALL end with no error. A run SHALL end with `failed` when the runner throws, and the job SHALL throw. A run SHALL end with `interrupted` when the job signal aborts, and the job SHALL throw. `error_message` SHALL have no line breaks and at most 200 characters.

#### Scenario: Blocked site query ends the run

- **GIVEN** the runner returns `{ outcome: 'blocked', errorKind: 'block' }` for the site query 2
- **WHEN** the cycle job of `dou` runs
- **THEN** the run has `status: 'blocked'` and `error_kind: 'block'`
- **AND** the runner does not get the site query 3
- **AND** the job resolves

#### Scenario: Runner error fails the run

- **GIVEN** the runner throws an error with `kind: 'network'` and the message `reset\nby peer` for the site query 2
- **WHEN** the cycle job of `dou` runs
- **THEN** `scrape_run_query` has a `failed` row for the site query 2
- **AND** the run has `status: 'failed'`, `error_kind: 'network'` and `error_message: 'reset by peer'`
- **AND** the job rejects with the same error

#### Scenario: Abort interrupts the run

- **GIVEN** the job signal aborts while the runner has the site query 1
- **WHEN** the runner of the site query 1 ends
- **THEN** the run has `status: 'interrupted'`
- **AND** the runner does not get the site query 2
- **AND** the job rejects

### Requirement: Run heartbeat

`progress(totals)` SHALL write the totals of the run and set `heartbeat_at` to the current time. The totals of the run are the totals of `prepare()` and of the done site queries, plus the given totals of the current site query. For a runner with `prepare()`, `found` and `new_count` of the site queries do not count. While a site query or `prepare()` runs, the job SHALL also set `heartbeat_at` every 60 seconds.

#### Scenario: Progress writes the heartbeat

- **GIVEN** the runner calls `progress({ pages: 2, requests: 3, found: 10, newCount: 4 })` at 10:05:00
- **WHEN** the test reads the run
- **THEN** the run has `pages: 2`, `requests: 3`, `found: 10`, `new_count: 4` and `heartbeat_at` 10:05:00

#### Scenario: Timer writes the heartbeat in a long site query

- **GIVEN** the fake timers of Vitest, and the runner resolves after 130 seconds with no `progress()` call
- **WHEN** the cycle job runs one site query
- **THEN** the job sets `heartbeat_at` 2 times while the site query runs
- **AND** the job has no timer after the site query ends

### Requirement: New site query job

A query job SHALL run one site query in a run with `kind: 'query'` and no cycle. It SHALL skip a site query that is not active, or that has a `last_scraped_at` less than 60 minutes old. Before it starts, it SHALL set each `running` run of the same job to `interrupted`.

#### Scenario: Query job runs one site query

- **WHEN** a query job of `dou` for the site query 1 runs
- **THEN** the run has `kind: 'query'`, no `cycle_id`, `queries_total: 1`, `queries_done: 1` and `status: 'done'`

#### Scenario: Recent site query is skipped

- **GIVEN** the site query 1 has `last_scraped_at` 10 minutes ago
- **WHEN** a query job of `dou` for the site query 1 runs
- **THEN** the runner gets no call and `scrape_run` gets no row
- **AND** the log has `Site query 1 skipped`

#### Scenario: Retry of a query job interrupts its old run

- **GIVEN** a run R1 of the query job J has `status: 'running'`
- **WHEN** the query job J of `dou` for the site query 1 runs again
- **THEN** R1 has `status: 'interrupted'`
- **AND** the new run has `status: 'done'`

### Requirement: Request of a new site query

`ScrapeRequestService.requestNewQuery(siteQuery)` SHALL send a query job to the queue of the site when the site is enabled, with the data `{ kind: 'query', site, siteQueryId }` and the key `query-<siteQueryId>`. It SHALL send nothing for a disabled site.

#### Scenario: API sends a query job

- **GIVEN** `SCRAPER_SITES` is `dou`
- **WHEN** `requestNewQuery()` runs for the `dou` site query 7
- **THEN** the fake pg-boss gets `send('scrape-site-dou', { kind: 'query', site: 'dou', siteQueryId: 7 }, { singletonKey: 'query-7' })`

#### Scenario: Disabled site gets no query job

- **GIVEN** `SCRAPER_SITES` is `dou`
- **WHEN** `requestNewQuery()` runs for a `djinni` site query
- **THEN** the fake pg-boss gets no `send()` call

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
