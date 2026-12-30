# Delta for email-sender

## ADDED Requirements

### Requirement: Email in a file

`FileEmailSender.send()` SHALL write the HTML and the plain text of the email to 2 files of `apps/back/email-files/`. It SHALL send no request. The log line SHALL have the path of the file and the subject, and SHALL NOT have the address or the text.

#### Scenario: Developer reads the email

- **WHEN** `FileEmailSender.send(message, 'email-digest/d1')` runs with a temporary folder
- **THEN** the folder has one `.html` file and one `.txt` file, and their names have `email-digest-d1`
- **AND** the `.txt` file has `Привіт`

#### Scenario: Log has only the path (SEC-10.6)

- **WHEN** `FileEmailSender.send(message, 'email-digest/d1')` runs
- **THEN** the logger has 1 line with the path of the `.txt` file and `2 new vacancies on Houndex`
- **AND** the line does not have `anna@example.com` or `Привіт`

## MODIFIED Requirements

### Requirement: Choice of the email sender

`EmailModule` SHALL give `ResendEmailSender` when `RESEND_API_KEY` has a value. With no value, it SHALL give `FileEmailSender` in development, and `LogEmailSender` outside development.

#### Scenario: Key turns on Resend

- **GIVEN** `RESEND_API_KEY` is `re_test_0123456789`
- **WHEN** a test module with `EmailModule` starts
- **THEN** `EMAIL_SENDER` is a `ResendEmailSender`

#### Scenario: Development with no key gives the files

- **GIVEN** `NODE_ENV` is `development` and `RESEND_API_KEY` has no value
- **WHEN** a test module with `EmailModule` starts
- **THEN** `EMAIL_SENDER` is a `FileEmailSender`

#### Scenario: No key gives the log

- **GIVEN** `NODE_ENV` is `production` and `RESEND_API_KEY` has no value
- **WHEN** a test module with `EmailModule` starts
- **THEN** `EMAIL_SENDER` is a `LogEmailSender`
