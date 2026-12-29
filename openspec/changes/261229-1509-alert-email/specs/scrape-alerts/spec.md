# Delta for scrape-alerts

Shared data of the examples:

- `row1` is the `alert_event` row of `blockedEvent` with the ID 1, `created_at` 2026-12-29T08:05:00Z and `sent_at` `null`.
- `row2` has the ID 2, the type `cycle.degraded`, the level `warning`, the site `happymonday`, the cycle 5, the run 11, `details` `{ previousFound: 242 }` and `sent_at` `null`.
- The fake `EMAIL_SENDER` keeps each message with its key.

## ADDED Requirements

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
