# Delta for auth-email

Shared data of the examples:

- U1 is a customer with the account email `anna@example.com`. The front app has the origin `https://app.example`.
- The database test empties `app_user` before each test. The fake `EmailSender` accepts each email, except where a scenario gives an error. "Fails with `quota`" means: it rejects with an `EmailError` with `kind: 'quota'`. The clock of the test is `2026-12-30T10:00:00Z`.

## ADDED Requirements

### Requirement: Content of the sign-in emails

Each sign-in email SHALL have the subject and the text of `design.md` §2 of change `261230-1535`, as HTML and as plain text. An email with a code SHALL show 2 groups of 4 digits. The subject SHALL NOT have the code.

#### Scenario: Code is easy to copy

- **WHEN** `codeEmail('code-new-account', '12345678')` runs
- **THEN** the subject is `Your code for a new Houndex account`
- **AND** a parser of the HTML finds one element with `user-select:all` and the text `12345678`, with no space
- **AND** the plain text has `1234 5678`

#### Scenario: Code email has the warning

- **WHEN** `codeEmail()` runs for each kind of code
- **THEN** the HTML and the plain text have `Never tell this code to anybody. Houndex never asks for it.`
- **AND** the subject does not have a digit

#### Scenario: Notices link to the front app

- **WHEN** `noticeEmail()` runs for `password-changed` and for `use-google` with `https://app.example`
- **THEN** the first email links to `https://app.example/forgot-password`
- **AND** the second email links to `https://app.example/sign-in`

### Requirement: Notice emails

The job SHALL send the notice of its kind to the current email of the customer. The sender SHALL be `Houndex <sign-in@account.houndex.online>`. It SHALL send nothing for a deleted customer.

#### Scenario: Owner gets the notice

- **WHEN** the job runs with `{ kind: 'password-changed', userId: <ID of U1> }`
- **THEN** the sender gets 1 email message to `anna@example.com` with the subject `Your Houndex password was changed`
- **AND** the email message has the sender `Houndex <sign-in@account.houndex.online>`, `replyTo` `support@houndex.online` and no header `List-Unsubscribe`

#### Scenario: Deleted customer gets no email

- **GIVEN** the row of U1 is deleted
- **WHEN** the job runs with the ID of U1
- **THEN** the sender gets no email message, and the job does not throw

### Requirement: Job of the sign-in emails

`AuthEmailJob` SHALL have the queue `auth-email` with 2 retries. A temporary error SHALL start a retry. A used up limit or a refused account SHALL send one alert `email.stopped` for each day and kind, with no retry. Outside development with no `RESEND_API_KEY`, the worker SHALL NOT have the job.

#### Scenario: Temporary error starts a retry

- **GIVEN** the sender fails with `temporary`
- **WHEN** the job runs for U1
- **THEN** the job throws an error

#### Scenario: Used up limit tells the developer

- **GIVEN** the sender fails with `quota`
- **WHEN** the job runs for U1 2 times
- **THEN** the job does not throw
- **AND** `ALERT_PORT` gets the event `email.stopped` with the level `critical` and `jobKey` `auth-email-2026-12-30-quota` for each run

#### Scenario: Log has no address (SEC-10.6)

- **GIVEN** the sender fails with `message`
- **WHEN** the job runs for U1
- **THEN** no log line and no alert has `anna@example.com`

#### Scenario: Worker with no key has no job

- **WHEN** `workerHandlers(env)` runs with `NODE_ENV` `production`, first with no `RESEND_API_KEY` and then with a value
- **THEN** only the second list has `AuthEmailJob`, with the queue `auth-email`, `retryLimit: 2` and `retryDelay: 30`
