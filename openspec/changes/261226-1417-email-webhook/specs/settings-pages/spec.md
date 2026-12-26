# Delta for settings-pages

Shared data of the examples (it replaces the line of the server in the purpose):

- The server returns the notification settings `{ emailDigest: false, emailStopped: false }`.

## ADDED Requirements

### Requirement: Text for a stopped email

The part `Email` of `/settings/notifications` SHALL tell the customer when the email service cannot send to the address.

#### Scenario: Page tells about the stopped email

- **GIVEN** the server returns `{ emailDigest: false, emailStopped: true }`
- **WHEN** the customer opens `/settings/notifications`
- **THEN** the page shows `The digest is off: the email service cannot send to your address. Write to support@houndex.online.`
- **AND** `support@houndex.online` is a link to `mailto:support@houndex.online`

#### Scenario: Working email has no such text

- **WHEN** the customer opens `/settings/notifications`
- **THEN** the page does not show `the email service cannot send to your address`
