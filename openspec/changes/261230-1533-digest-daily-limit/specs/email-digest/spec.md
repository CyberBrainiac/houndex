# Delta for email-digest

## ADDED Requirements

### Requirement: Daily limit of the digests

The job SHALL send 60 digests at most for each day in Kyiv. It SHALL count the digests of an earlier run of the same day. A customer over the limit SHALL get the vacancies in the next digest. The job SHALL then send one alert for the day.

#### Scenario: Digest after the limit waits for the next day

- **GIVEN** `email_digest` has 59 `sent` digests of today for other customers
- **WHEN** the job runs for U1 and U2, U1 first
- **THEN** the sender gets 1 email message, for U1
- **AND** `email_digest` has no row of U2 for today
- **AND** the job does not throw

#### Scenario: Customer over the limit loses no vacancy

- **GIVEN** the limit stopped the job before U2 on `2026-12-26`
- **WHEN** the job runs at `2026-12-27T17:00:00Z`
- **THEN** U2 gets 1 email message with the new vacancy of `2026-12-26`

#### Scenario: Developer gets an alert

- **GIVEN** `email_digest` has 60 `sent` digests of today
- **WHEN** the job runs for U1 2 times
- **THEN** the sender gets no email message
- **AND** `ALERT_PORT` gets the event `email.stopped` with the level `warning`, `details.reason` `digest_limit` and `jobKey` `digest-2026-12-26-limit`

#### Scenario: Limit is not used up

- **GIVEN** `email_digest` has 10 `sent` digests of today
- **WHEN** the job runs for U1 and U2
- **THEN** the sender gets 2 email messages
- **AND** `ALERT_PORT` gets no event
