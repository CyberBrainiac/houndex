# email-unsubscribe

## Purpose

A person stops the email digest from the email itself, with no sign-in. The link opens a page with one button. The button "Unsubscribe" of Gmail and other mail services works too. The token of the email can only turn the digest off.

Shared data of the examples:

- U1 is a customer with the digest on. T1 is the ID of a `sent` digest of U1. U2 is another customer with the digest on.
- "The back app returns" gives the response of `POST /email-digests/unsubscribe` in a test of the front app.

## Requirements

### Requirement: Turn the digest off with a token

`POST /email-digests/unsubscribe` with `{ token }` SHALL turn off the email digest of the customer who got the digest with this ID. The route SHALL need no session. It SHALL return `204`, also when the digest is off already.

#### Scenario: Token turns the digest off

- **WHEN** a client sends `POST /email-digests/unsubscribe` with `{ token: T1 }` and no session
- **THEN** the response is `204`
- **AND** `email_digest_since` of U1 is `null`, and the digest of U2 is on

#### Scenario: Second click is not an error

- **GIVEN** the client sent T1 before
- **WHEN** the client sends `POST /email-digests/unsubscribe` with `{ token: T1 }` again
- **THEN** the response is `204`

#### Scenario: Unknown token (SEC-01.2)

- **WHEN** a client sends `POST /email-digests/unsubscribe` with a random UUID version 4
- **THEN** the response is `404`
- **AND** the digests of U1 and U2 are on

#### Scenario: Wrong token is refused (SEC-02.1)

- **WHEN** a client sends `POST /email-digests/unsubscribe` with `{}`, `{ token: 'abc' }` and `{ token: T1, userId: '<ID of U2>' }`
- **THEN** each response is `400`
- **AND** the digests of U1 and U2 are on

#### Scenario: Form body is refused (SEC-01.11)

- **WHEN** a client sends `POST /email-digests/unsubscribe` with a form body
- **THEN** the response is `415`

#### Scenario: Request from another site is refused (SEC-01.12)

- **WHEN** a client sends `POST /email-digests/unsubscribe` with `{ token: T1 }` and `Sec-Fetch-Site: cross-site`
- **THEN** the response is `403`

### Requirement: Unsubscribe page

The public page `/unsubscribe` SHALL show a button that turns the digest off with the token of the address. The page SHALL NOT turn the digest off when it opens.

#### Scenario: Page opens and changes nothing (SEC-01.10)

- **WHEN** a person opens `/unsubscribe?token=<T1>`
- **THEN** the page shows the button `Turn off the email digest`
- **AND** the app sends no request

#### Scenario: Person turns the digest off

- **GIVEN** the person opened `/unsubscribe?token=<T1>`
- **WHEN** the person clicks `Turn off the email digest`
- **THEN** the app sends `POST /email-digests/unsubscribe` with `{ token: T1 }`
- **AND** a status element shows `The email digest is off. You can turn it on again in the settings.`
- **AND** the page has a link to `/settings/notifications`

#### Scenario: Link of a deleted account

- **GIVEN** the back app returns `404`
- **WHEN** the person clicks `Turn off the email digest`
- **THEN** an alert shows `This link does not work. Turn off the email digest in the settings.`

#### Scenario: Address with no token

- **WHEN** a person opens `/unsubscribe`, `/unsubscribe?token=abc` and `/unsubscribe?token=a&token=b`
- **THEN** each page shows `This link does not work. Turn off the email digest in the settings.` and no button

#### Scenario: Digest does not go off

- **GIVEN** the request fails with a network error
- **WHEN** the person clicks `Turn off the email digest`
- **THEN** an alert shows `Cannot reach the server. Try again later.`
- **AND** the button is still on the page

### Requirement: One-click unsubscribe

`POST /api/unsubscribe?token=<token>` of the front app SHALL turn the digest off for a request of a mail service with a form body. It SHALL NOT use a cookie of the request. `GET /api/unsubscribe` SHALL only redirect to the page `/unsubscribe`.

#### Scenario: Mail service turns the digest off

- **GIVEN** the back app returns `204`
- **WHEN** a mail service sends `POST /api/unsubscribe?token=<T1>` with the form body `List-Unsubscribe=One-Click`
- **THEN** the front app sends `POST /email-digests/unsubscribe` with `{ token: T1 }` and with no cookie
- **AND** the response is `200` with no body

#### Scenario: Mail service has a wrong token (SEC-02.1)

- **WHEN** a mail service sends `POST /api/unsubscribe?token=abc`, and then `POST /api/unsubscribe`
- **THEN** each response is `404`
- **AND** the front app sends no request to the back app

#### Scenario: Back app does not answer

- **GIVEN** the back app returns `500`
- **WHEN** a mail service sends `POST /api/unsubscribe?token=<T1>`
- **THEN** the response is `503`

#### Scenario: Address of the header opens as a link (SEC-01.10)

- **WHEN** a person opens `GET /api/unsubscribe?token=<T1>`
- **THEN** the response is `303` with `Location: /unsubscribe?token=<T1>`
- **AND** the front app sends no request to the back app
