# scrape-alerts

## Purpose

The scraper tells the developer when a site needs a person: the site blocks the scraper, the layout of a site changed, a result page is not found, a site that had vacancies gives none, or a site job fails after all its retries. Each alert event is saved in the alert outbox and written to the log one time for each site in a cycle, a query run or a job. The worker sends the new events to the developer by email every 5 minutes. An alert event has no private data.

Shared data of the examples:

- A database test uses the test database after `db:deploy` and empties `alert_event` before each test. A spy on the logger of `OutboxAlertService` records the log lines.
- `blockedEvent` is `{ type: 'site.blocked', level: 'critical', site: 'dou', cycleId: 5, runId: 9, details: { errorKind: 'block' } }`.
- The site job tests use the fake runner and the data of change `261217-1325`, with a fake `ALERT_PORT`.

For the requirements of change `261229-1509`:

- `row1` is the `alert_event` row of `blockedEvent` with the ID 1, `created_at` 2026-12-29T08:05:00Z and `sent_at` `null`.
- `row2` has the ID 2, the type `cycle.degraded`, the level `warning`, the site `happymonday`, the cycle 5, the run 11, `details` `{ previousFound: 242 }` and `sent_at` `null`.
- The fake `EMAIL_SENDER` keeps each message with its key.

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

#### Scenario: Empty feed after a good cycle sends cycle.degraded

- **GIVEN** the last earlier `done` cycle run of `happymonday` has `found: 239`
- **AND** `prepare()` of the runner returns `done` with `found: 0`, and each site query returns `done` with `found: 20`
- **WHEN** the cycle job of `happymonday` runs
- **THEN** the fake `ALERT_PORT` gets 1 event with `type` `cycle.degraded`, `site` `happymonday` and `details.previousFound` 239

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

### Requirement: Email of the new alerts

`AlertEmailJob` SHALL run every 5 minutes. It SHALL send the `alert_event` rows with `sent_at` `null` in one email to `support@houndex.online`, the lowest ID first and 50 at most. After the email service accepts the email, it SHALL set `sent_at` of these rows to now. A failed send SHALL change no row.

#### Scenario: Two new alerts give one email

- **GIVEN** the table has `row1` and `row2`
- **WHEN** the job runs
- **THEN** `EMAIL_SENDER` gets 1 message to `support@houndex.online` with the key `alert-email/1-2-2`
- **AND** `row1` and `row2` have a `sent_at`

#### Scenario: Sent alerts give no email

- **GIVEN** each row of the table has a `sent_at`
- **WHEN** the job runs
- **THEN** `EMAIL_SENDER` gets no message

#### Scenario: Failed send keeps the alerts

- **GIVEN** the table has `row1`, and `EMAIL_SENDER` rejects with an `EmailError` with `kind: 'temporary'`
- **WHEN** the job runs
- **THEN** `row1` has `sent_at` `null`
- **AND** the logger has 1 line with `temporary`

#### Scenario: Repeated send has the same key and the same message

- **GIVEN** the table has `row1`, and the first call of `EMAIL_SENDER` rejects with `kind: 'temporary'`
- **WHEN** the job runs at 2026-12-29T08:10:00Z and again at 2026-12-29T08:15:00Z
- **THEN** the 2 calls have the same key and equal messages
- **AND** `row1` has a `sent_at`

#### Scenario: Many alerts go out in parts

- **GIVEN** the table has 60 rows with `sent_at` `null`
- **WHEN** the job runs
- **THEN** `EMAIL_SENDER` gets 1 message with the 50 rows of the lowest IDs
- **AND** 10 rows have `sent_at` `null`

### Requirement: Content of the alert email

`alertEmail(alerts)` SHALL give the subject, the HTML and the plain text of change `261229-1509` `design.md` §2. The HTML SHALL have each value with character references in place of the special characters.

#### Scenario: One alert

- **WHEN** `alertEmail([row1])` runs
- **THEN** the subject is `Houndex alert: site.blocked, dou`
- **AND** the text has `CRITICAL site.blocked`, `Site: DOU`, `Time: 29 Dec 2026, 10:05`, `Cycle: 5`, `Run: 9` and `errorKind: block`

#### Scenario: More alerts

- **WHEN** `alertEmail([row1, row2])` runs
- **THEN** the subject is `Houndex: 2 alerts`
- **AND** the text has `CRITICAL site.blocked`, and then `WARNING cycle.degraded` with `previousFound: 242`

#### Scenario: Alert with no site

- **WHEN** `alertEmail()` runs with an alert with the type `email.stopped`, no site, no cycle and no run
- **THEN** the subject is `Houndex alert: email.stopped`
- **AND** the text has no `Site:`, no `Cycle:` and no `Run:`

#### Scenario: Text of a site cannot add HTML (SEC-08.6)

- **WHEN** `alertEmail()` runs with `row1` with `details` `{ message: '<img src=x>' }`
- **THEN** the HTML has `&#60;img src=x&#62;` and no `<img`

### Requirement: Alert email job of the worker

The worker SHALL have the queue `alert-email` when it runs in development or when `RESEND_API_KEY` has a value. Else it SHALL NOT have this queue, and the log SHALL tell the reason.

#### Scenario: Alert email job has its schedule

- **GIVEN** `RESEND_API_KEY` has a value
- **WHEN** the test builds the handlers of `worker.module.ts`
- **THEN** a handler has the queue `alert-email`, the schedule `*/5 * * * *` and `retryLimit: 0`

#### Scenario: No key turns the alert emails off

- **GIVEN** `NODE_ENV` is `production`, and `RESEND_API_KEY` has no value
- **WHEN** the worker module registers
- **THEN** no handler has the queue `alert-email`
- **AND** the log has 1 line with `RESEND_API_KEY`, and it names the alert emails
