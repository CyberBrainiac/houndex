# scrape-alerts

## Purpose

The scraper tells the developer when a site needs a person: the site blocks the scraper, the layout of a site changed, a result page is not found, a site that had vacancies gives none, or a site job fails after all its retries. Each alert event is saved in the alert outbox and written to the log one time for each site in a cycle, a query run or a job. The admin alert channel of a later change sends the saved events. An alert event has no private data.

Shared data of the examples:

- A database test uses the test database after `db:deploy` and empties `alert_event` before each test. A spy on the logger of `OutboxAlertService` records the log lines.
- `blockedEvent` is `{ type: 'site.blocked', level: 'critical', site: 'dou', cycleId: 5, runId: 9, details: { errorKind: 'block' } }`.
- The site job tests use the fake runner and the data of change `261217-1325`, with a fake `ALERT_PORT`.

## Requirements

### Requirement: Alert outbox

`OutboxAlertService.send(event)` SHALL write one `alert_event` row for each `dedup_key` of `design.md` AL3, and SHALL write one log line for a new row: `error` for a `critical` event, `warn` for a `warning` event. A second event with the same key SHALL write no row and no log line.

#### Scenario: Critical event is saved and logged

- **WHEN** `send(blockedEvent)` runs
- **THEN** `alert_event` has 1 row with `type` `site.blocked`, `dedup_key` `site.blocked|dou|cycle-5` and `sent_at` `null`
- **AND** the logger has 1 `error` line with `Alert site.blocked` and `dou`

#### Scenario: Same event in one cycle is sent once

- **WHEN** `send(blockedEvent)` runs two times, the second time with `runId: 10`
- **THEN** `alert_event` has 1 row
- **AND** the logger has 1 line

#### Scenario: Event of a query run uses the run

- **WHEN** `send()` runs with `blockedEvent` with `cycleId: null`
- **THEN** the row has `dedup_key` `site.blocked|dou|run-9`

#### Scenario: Event of a job uses the job key

- **WHEN** `send()` runs with `{ type: 'job.dead', level: 'critical', site: 'dou', cycleId: 5, runId: null, jobKey: 'cycle-5', details: { kind: 'cycle', cycleId: 5 } }`
- **THEN** the row has `dedup_key` `job.dead|dou|job-cycle-5`

#### Scenario: Warning is logged as a warning

- **WHEN** `send()` runs with `{ type: 'cycle.degraded', level: 'warning', site: 'dou', cycleId: 5, runId: 9, details: {} }`
- **THEN** the logger has 1 `warn` line with `Alert cycle.degraded`

### Requirement: Alerts at the end of a run

`ScrapeSiteJob` SHALL send the event of change `261217-1355` `design.md` §3 that fits the end of a run, and no event for other run ends. A failed send SHALL NOT change the end of the run.

#### Scenario: Blocked run sends site.blocked

- **GIVEN** the runner returns `{ outcome: 'blocked', errorKind: 'block' }` for the site query 2
- **WHEN** the cycle job of `dou` runs
- **THEN** the fake `ALERT_PORT` gets 1 event with `type` `site.blocked`, `site` `dou` and the `cycleId` and `runId` of the run

#### Scenario: Layout error sends parser.layout_changed

- **GIVEN** the runner throws a `ScrapeError` with `kind: 'layout'` for the site query 2
- **WHEN** the cycle job of `dou` runs
- **THEN** the fake `ALERT_PORT` gets 1 event with `type` `parser.layout_changed` and `details.siteQueryId` 2
- **AND** the job rejects

#### Scenario: Network error sends no alert

- **GIVEN** the runner throws a `ScrapeError` with `kind: 'network'`
- **WHEN** the cycle job of `dou` runs
- **THEN** the fake `ALERT_PORT` gets no event

#### Scenario: Empty cycle after a good one sends cycle.degraded

- **GIVEN** the last earlier `done` cycle run of `dou` has `found: 40`
- **AND** the runner returns `done` with `found: 0` for each site query
- **WHEN** the cycle job of `dou` runs
- **THEN** the fake `ALERT_PORT` gets 1 event with `type` `cycle.degraded`, `level` `warning` and `details.previousFound` 40

#### Scenario: Empty retry run of a good cycle sends nothing

- **GIVEN** the last earlier `done` cycle run of `dou` has `found: 40`
- **AND** a `failed` run of `dou` in the cycle has `found: 12` and a `done` row for the site queries 1 and 2
- **AND** the runner returns `done` with `found: 0` for the site query 3
- **WHEN** the cycle job of `dou` runs
- **THEN** the fake `ALERT_PORT` gets no event

#### Scenario: Failed alert does not fail the job

- **GIVEN** the fake `ALERT_PORT` rejects each event
- **AND** the runner returns `{ outcome: 'blocked', errorKind: 'block' }` for the site query 2
- **WHEN** the cycle job of `dou` runs
- **THEN** the job resolves, and the run has the status `blocked`

#### Scenario: First empty cycle sends nothing

- **GIVEN** `dou` has no earlier `done` cycle run
- **AND** the runner returns `done` with `found: 0` for each site query
- **WHEN** the cycle job of `dou` runs
- **THEN** the fake `ALERT_PORT` gets no event

### Requirement: Dead site job alert

Each site queue SHALL have the option `deadLetter: 'scrape-dead'`. `ScrapeDeadJob` SHALL send `job.dead` for each job of the queue `scrape-dead`, with the site and the kind of the job data, and the singleton key of the site job as `jobKey`.

#### Scenario: Site queues have the dead-letter queue

- **GIVEN** `SCRAPER_SITES` is `djinni,dou`
- **WHEN** the test builds the handlers of `worker.module.ts`
- **THEN** `scrape-site-djinni` and `scrape-site-dou` have `deadLetter: 'scrape-dead'`
- **AND** a handler has the queue `scrape-dead`

#### Scenario: Dead cycle job sends job.dead

- **WHEN** `ScrapeDeadJob` handles a job with the data `{ kind: 'cycle', site: 'dou', cycleId: 5 }`
- **THEN** the fake `ALERT_PORT` gets 1 event with `type` `job.dead`, `level` `critical`, `site` `dou`, `jobKey` `cycle-5` and `details` `{ kind: 'cycle', cycleId: 5 }`

#### Scenario: Dead query job sends job.dead

- **WHEN** `ScrapeDeadJob` handles a job with the data `{ kind: 'query', site: 'djinni', siteQueryId: 7 }`
- **THEN** the fake `ALERT_PORT` gets 1 event with `type` `job.dead`, `site` `djinni`, `cycleId` `null`, `jobKey` `query-7` and `details` `{ kind: 'query', siteQueryId: 7 }`

#### Scenario: Job that ends the retries goes to the dead-letter queue

- **GIVEN** a database test with the worker, and the fake runner throws for each attempt
- **WHEN** the test sends a cycle job of `dou` with `retryLimit: 0`
- **THEN** the queue `scrape-dead` gets 1 job with the same data

### Requirement: No private data in alerts

An alert event SHALL NOT have a vacancy text, an HR contact, a cookie or a query string, and its `message` SHALL have no line breaks, at most 200 characters, and no query string of a URL. `error_message` of the run SHALL have no query string of a URL either.

#### Scenario: Message of a layout error is cut

- **GIVEN** the runner throws a `ScrapeError` with `kind: 'layout'` and a message of 300 characters that has a line break and the URL `https://jobs.dou.ua/vacancies/feeds/?search=node.js`
- **WHEN** the cycle job of `dou` runs
- **THEN** `details.message` of the event has at most 200 characters and no line break
- **AND** no value of `details` has `search=`
- **AND** `error_message` of the run has no `search=`
