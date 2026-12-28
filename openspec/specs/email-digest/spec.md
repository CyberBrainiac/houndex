# email-digest

## Purpose

Each evening, a customer gets one email with the vacancies that are new for this customer. With no new vacancy, no email comes. A failed send does not lose vacancies and does not send an email two times.

Shared data of the examples:

- The database test empties `app_user`, `vacancy`, `site_query` and `email_digest` before each test. The clock of the test is `2026-12-26T17:00:00Z` (19:00 in Kyiv), except where a scenario gives another time.
- U1 is a customer with the address `anna@example.com` and one search request with the link L1, which is 10 days old. The digest of U1 is on since `2026-12-20T10:00:00Z`.
- V1 is a vacancy in the feed of U1 with the status `new`. L1 found it at `2026-12-26T08:00:00Z`.
- U2 is a customer with the digest on and with a new vacancy.
- The fake `EmailSender` accepts each email, except where a scenario gives an error. "Fails with `quota`" means: it rejects with an `EmailError` with `kind: 'quota'`.

## Requirements

### Requirement: Vacancies of a digest

The digest of a customer SHALL have each vacancy of the feed with the status `new` and with its first find in the period. The period SHALL start after the later one of two times: the time when the customer turned the digest on, and the end of the last sent digest. It SHALL end 5 minutes before the run. With no such vacancy, the job SHALL send no email and SHALL save no digest.

#### Scenario: Customer gets the new vacancies

- **WHEN** the job runs
- **THEN** the sender gets 1 email message to `anna@example.com` with the title of V1
- **AND** `email_digest` has 1 row of U1 with the day `2026-12-26`, the status `sent` and `found_until` `2026-12-26T16:55:00Z`

#### Scenario: No new vacancy sends no email

- **GIVEN** U1 has a `sent` digest of `2026-12-25` with `found_until` `2026-12-26T09:00:00Z`
- **WHEN** the job runs
- **THEN** the sender gets no email message
- **AND** `email_digest` has no row of the day `2026-12-26`

#### Scenario: Opened vacancy is not in the digest

- **GIVEN** V1 has the status `viewed` for U1
- **WHEN** the job runs
- **THEN** the sender gets no email message

#### Scenario: Old vacancy on a second site is not new

- **GIVEN** U1 has a `sent` digest of `2026-12-25` with `found_until` `2026-12-26T09:00:00Z`
- **AND** L1 found a posting of V1 on a second site at `2026-12-26T12:00:00Z`
- **WHEN** the job runs
- **THEN** the sender gets no email message

#### Scenario: Vacancy before the choice of the customer

- **GIVEN** the digest of U1 is on since `2026-12-26T09:00:00Z`
- **WHEN** the job runs
- **THEN** the sender gets no email message

#### Scenario: Vacancy of a failed digest comes again

- **GIVEN** U1 has a `failed` digest of `2026-12-25` with `found_until` `2026-12-26T09:00:00Z`
- **WHEN** the job runs
- **THEN** the sender gets 1 email message with the title of V1

#### Scenario: Digest is off

- **GIVEN** the digest of U1 is off
- **WHEN** the job runs
- **THEN** the sender gets no email message

#### Scenario: Vacancies of another customer stay private (SEC-01.1)

- **WHEN** the job runs for U1 and U2
- **THEN** the email message of U1 does not have the vacancy of U2

### Requirement: One digest a day

The job SHALL send one digest at most to a customer for each day in Kyiv. It SHALL save the email message before it sends it. A retry SHALL send the saved email message with the same idempotency key. The job SHALL delete the saved email message after the last try.

#### Scenario: Second run of one day sends nothing

- **GIVEN** the job sent the digest of U1 today
- **AND** L1 found one more vacancy after the first run
- **WHEN** the job runs again
- **THEN** the sender gets no email message

#### Scenario: Retry sends the same email

- **GIVEN** the sender failed with `temporary` for U1, and L1 then found one more vacancy
- **WHEN** the job runs again
- **THEN** the sender gets the email message of the first try with the same bytes in JSON
- **AND** the idempotency key is `email-digest/<ID of the digest>` in the 2 tries

#### Scenario: Saved email goes away (SEC-02.4)

- **WHEN** the job sends the digest of U1
- **THEN** `message` of the row is `null`

#### Scenario: Digest of an earlier day is too old

- **GIVEN** U1 has a `pending` digest of `2026-12-25`
- **WHEN** the job runs
- **THEN** this digest has the status `failed` and no `message`
- **AND** the sender gets 1 email message for the digest of `2026-12-26`
- **AND** `ALERT_PORT` gets 1 event `email.stopped` with the level `warning` and `details.reason` `temporary`

#### Scenario: Day after midnight in UTC

- **GIVEN** the clock is `2026-12-26T22:30:00Z`
- **WHEN** the job runs
- **THEN** the digest of U1 has the day `2026-12-27`

### Requirement: Errors of the digest

The job SHALL choose the next step from the kind of the `EmailError`. One refused email message SHALL NOT stop the digests of other customers. A used up limit or a refused account SHALL stop the job and SHALL send one alert `email.stopped` for each day and kind.

#### Scenario: Refused message does not stop the others

- **GIVEN** the sender fails with `message` for U1
- **WHEN** the job runs for U1 and U2
- **THEN** the digest of U1 has the status `failed` and `error_kind` `message`
- **AND** the digest of U2 has the status `sent`

#### Scenario: Used up limit stops the job

- **GIVEN** the sender fails with `quota` for U1
- **WHEN** the job runs for U1 and U2, U1 first
- **THEN** the sender gets 1 call, and the job does not throw
- **AND** the digest of U1 has the status `failed`, and U2 has no digest
- **AND** `ALERT_PORT` gets 1 event `email.stopped` with the level `critical` and `jobKey` `digest-2026-12-26-quota`

#### Scenario: Refused account stops the job

- **GIVEN** the sender fails with `refused` for U1
- **WHEN** the job runs for U1 and U2, U1 first
- **THEN** the sender gets 1 call
- **AND** `ALERT_PORT` gets 1 event `email.stopped` with `details.reason` `refused`

#### Scenario: Temporary error waits for the retry

- **GIVEN** the sender fails with `temporary` for U1
- **WHEN** the job runs for U1 and U2, U1 first
- **THEN** the digest of U2 has the status `sent`, and the digest of U1 is `pending`
- **AND** the job throws an error, so the queue retries it

#### Scenario: Three temporary errors stop the loop

- **GIVEN** 4 customers have a new vacancy, and the sender fails with `temporary` for each one
- **WHEN** the job runs
- **THEN** the sender gets 3 calls, and the job throws an error

#### Scenario: Log has no private data (SEC-10.6)

- **GIVEN** the sender fails with `message` for U1
- **WHEN** the job runs
- **THEN** no log line and no alert has `anna@example.com` or the title of V1

### Requirement: Order of the customers

The job SHALL start with the customers with no sent digest, and then SHALL take the customer with the oldest sent digest first.

#### Scenario: Customer who waits longer is first

- **GIVEN** the last sent digest of U1 is of `2026-12-25`, the one of U2 is of `2026-12-24`, and U3 has none
- **WHEN** the job runs
- **THEN** the sender gets the email messages in the order U3, U2, U1

### Requirement: Content of the digest email

The email SHALL have the content of `design.md` §4 of change `261226-1415` as HTML and as plain text. It SHALL show 20 vacancies at most and the number of the others. It SHALL escape each text of a vacancy.

#### Scenario: Email with 1 vacancy

- **GIVEN** V2 has the title `Node.js Developer`, no company, the salary 2000–3000 USD for a month, the city `Kyiv` and the site `dou`
- **WHEN** `digestEmail()` runs with V2 and `total: 1`
- **THEN** the subject is `1 new vacancy on Houndex`
- **AND** the HTML and the text have `Node.js Developer`, `Company not shown`, `2000–3000 USD`, `Kyiv` and `Open on DOU`
- **AND** the HTML links to `/vacancies/<ID of V2>`, `/vacancies?status=new` and `/settings/notifications` of the front app

#### Scenario: Email with more than 20 vacancies

- **WHEN** `digestEmail()` runs with 20 vacancies and `total: 31`
- **THEN** the subject is `31 new vacancies on Houndex`
- **AND** the HTML and the text have `And 11 more.`

#### Scenario: HTML in a title is text (SEC-05.8)

- **GIVEN** the title of a vacancy is `<img src=x onerror=alert(1)> "Dev" & Co`
- **WHEN** `digestEmail()` runs
- **THEN** a parser of the HTML finds no `img` element
- **AND** the text of the link of the vacancy is the title

#### Scenario: Unsafe address of a site has no link

- **GIVEN** the address of the site `dou` is `javascript:alert(1)`
- **WHEN** `digestEmail()` runs
- **THEN** the HTML and the text do not have `javascript:`

#### Scenario: Long digest stays below the limit of Gmail

- **GIVEN** 20 vacancies with 3 sites each, and titles and companies of 200 Cyrillic letters
- **WHEN** `digestEmail()` runs
- **THEN** the HTML has less than 100,000 bytes

### Requirement: Digest job of the worker

The worker SHALL run `EmailDigestJob` each day at 19:00 Kyiv time. Outside development with no `RESEND_API_KEY`, the worker SHALL NOT have the job and SHALL write one log line at its start.

#### Scenario: Worker with a key has the job

- **GIVEN** `NODE_ENV` is `production` and `RESEND_API_KEY` has a value
- **WHEN** `workerHandlers(env)` runs
- **THEN** the list has `EmailDigestJob`
- **AND** its schedule is `0 19 * * *`

#### Scenario: Production with no key has no job

- **GIVEN** `NODE_ENV` is `production` and `RESEND_API_KEY` has no value
- **WHEN** the worker module registers
- **THEN** the list of the handlers does not have `EmailDigestJob`
- **AND** the logger has 1 line with `RESEND_API_KEY`

#### Scenario: Development with no key has the job

- **GIVEN** `NODE_ENV` is `development` and `RESEND_API_KEY` has no value
- **WHEN** `workerHandlers(env)` runs
- **THEN** the list has `EmailDigestJob`

### Requirement: Unsubscribe link in the email

Each digest SHALL have a link to `/unsubscribe` of the front app with the ID of the digest as the token. It SHALL also have the headers `List-Unsubscribe` and `List-Unsubscribe-Post` of RFC 8058.

#### Scenario: Footer has the link

- **GIVEN** the ID of the digest is T1, and the front app has the origin `https://app.example`
- **WHEN** `digestEmail()` runs
- **THEN** the HTML has a link `Unsubscribe` to `https://app.example/unsubscribe?token=<T1>`
- **AND** the text has the same address

#### Scenario: Headers of the mail services

- **GIVEN** the front app has the origin `https://app.example`
- **WHEN** the job sends the digest of U1
- **THEN** the email message has the header `List-Unsubscribe` with `<https://app.example/api/unsubscribe?token=<ID of the digest>>`
- **AND** the email message has the header `List-Unsubscribe-Post` with `List-Unsubscribe=One-Click`
