# Delta for email-digest

## ADDED Requirements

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
