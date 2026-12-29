# Delta for scrape-run

## MODIFIED Requirements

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
