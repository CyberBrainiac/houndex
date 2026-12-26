# Delta for settings-pages

Shared data of the examples (it replaces the line of the notification settings in the purpose):

- The server returns the notification settings `{ emailDigest: false }`.
- The demo store has the Telegram settings `{ connected: false, frequency: 'once_a_day' }`.

## REMOVED Requirements

### Requirement: Digest settings

Reason: the email digest and Telegram have separate forms. The requirements "Email digest setting" and "Telegram frequency" replace it.

## MODIFIED Requirements

### Requirement: Telegram connection

The part `Telegram` of `/settings/notifications` SHALL show if Telegram is connected, and SHALL let the customer connect and disconnect it.

#### Scenario: Customer connects Telegram

- **GIVEN** the customer opened `/settings/notifications`, and the page shows `Telegram is not connected.`
- **WHEN** the customer clicks `Connect Telegram`
- **THEN** the page shows `Telegram is connected. The bot sends the new vacancies to you.` and the button `Disconnect Telegram`

#### Scenario: Customer disconnects Telegram

- **GIVEN** the store has `connected: true`
- **WHEN** the customer opens the page and clicks `Disconnect Telegram`
- **THEN** the page shows `Telegram is not connected.`

## ADDED Requirements

### Requirement: Email digest setting

The part `Email` of `/settings/notifications` SHALL show the choice of the customer for the email digest. The button `Save` SHALL send `PUT /notification-settings` with `{ emailDigest }`. The part SHALL tell that the digest comes 1 time a day at most.

#### Scenario: Email digest is off at the start

- **WHEN** a customer opens `/settings/notifications`
- **THEN** the checkbox `Send the digest to my email` is not checked
- **AND** the page shows `One email a day at most, at about 19:00 Kyiv time. No new vacancies, no email.`

#### Scenario: Customer turns the email digest on

- **GIVEN** the customer checked `Send the digest to my email`
- **WHEN** the customer clicks `Save`
- **THEN** the app sends `PUT /notification-settings` with `{ emailDigest: true }`
- **AND** a status element shows `The settings are saved.`

#### Scenario: Email digest does not save

- **GIVEN** `PUT /notification-settings` fails with a network error, and the customer checked the checkbox
- **WHEN** the customer clicks `Save`
- **THEN** an alert shows `Cannot reach the server. Try again later.`
- **AND** the checkbox is still checked

#### Scenario: Settings do not load

- **GIVEN** `GET /notification-settings` fails with `500 Internal Server Error`
- **WHEN** a customer opens `/settings/notifications`
- **THEN** the part `Email` shows an error block with the button `Try again`
- **AND** the part `Telegram` shows `Telegram is not connected.`

### Requirement: Telegram frequency

The part `Telegram` of `/settings/notifications` SHALL have a form with the frequency of the messages in Telegram. The button `Save the frequency` SHALL save the value in the demo store.

#### Scenario: First value of the frequency

- **WHEN** a customer opens `/settings/notifications`
- **THEN** the group `Frequency` has `2 times a day`, `1 time a day` and `1 time in 2 days`
- **AND** the frequency `1 time a day` is selected

#### Scenario: Customer saves the frequency

- **GIVEN** the customer selected `2 times a day`
- **WHEN** the customer clicks `Save the frequency`
- **THEN** the store has `frequency: 'twice_a_day'`
- **AND** a status element shows `The settings are saved.`

#### Scenario: Frequency does not save

- **GIVEN** `updateTelegramFrequency()` rejects with an `ApiError` of the code `NETWORK_ERROR`, and the customer selected `2 times a day`
- **WHEN** the customer clicks `Save the frequency`
- **THEN** an alert shows `Cannot reach the server. Try again later.`
- **AND** the frequency `2 times a day` is still selected
