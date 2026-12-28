# settings-pages

## Purpose

A customer sees the account, sets the notifications and controls the tokens of the AI agents.

Shared data of the examples:

- "The demo customer" is the shared data of the capability `front-access`.
- The server returns the notification settings `{ emailDigest: false, emailStopped: false }`.
- The demo store has the Telegram settings `{ connected: false, frequency: 'once_a_day' }`.
- The demo store has one agent token T1: `{ id: 1, name: 'Claude', createdAt: '2026-12-22T08:05:00Z', lastUsedAt: null }`.

## Requirements

### Requirement: Account page

The page `/settings` SHALL show the name and the email of the session. The button `Delete the account` SHALL ask a second time, and then delete the account with `DELETE /me` and end the session.

#### Scenario: Data of the account

- **GIVEN** the session of the demo customer
- **WHEN** the customer opens `/settings`
- **THEN** the page shows `Name: Demo customer` and `Email: customer@demo.example`

#### Scenario: Customer deletes the account

- **GIVEN** the customer clicked `Delete the account`, and the React Query cache has data
- **WHEN** the customer clicks `Delete the account` in the question
- **THEN** the app sends `DELETE /me`, and then calls `endSession()`
- **AND** the React Query cache has no data

#### Scenario: Account is not deleted after an error

- **GIVEN** `deleteAccount()` rejects with an `ApiError` of the code `NETWORK_ERROR`
- **WHEN** the customer confirms the deletion
- **THEN** an alert shows `Cannot reach the server. Try again later.`
- **AND** the app does not call `endSession()`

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

### Requirement: List of agent tokens

The page `/settings/agent-access` SHALL show the name, the creation date and the last use of each token. It SHALL NOT show the text of a token in the list.

#### Scenario: Token that no agent used

- **WHEN** a customer opens `/settings/agent-access`
- **THEN** the page shows `Claude`, `Created: 22 Dec 2026` and `Not used yet`

#### Scenario: List has no token text (SEC-02.4)

- **WHEN** the code calls `listAgentTokens()`
- **THEN** each item has only the keys `id`, `name`, `createdAt` and `lastUsedAt`

### Requirement: New agent token

The button `Create a token` SHALL make a token with the name of the form and SHALL show the text of the token one time. A customer SHALL have 5 tokens at most.

#### Scenario: Customer creates a token

- **GIVEN** the customer wrote `Agent` in `Token name`
- **WHEN** the customer clicks `Create a token`
- **THEN** the page shows `Copy the token now. Houndex does not show it again.` and the token `demo-token-2-not-real`
- **AND** the list has the item `Agent`

#### Scenario: Token text goes away

- **GIVEN** the page shows a new token
- **WHEN** the customer clicks `Close`
- **THEN** the page does not show the text of the token

#### Scenario: Wrong token name

- **GIVEN** the customer wrote only spaces in `Token name`
- **WHEN** the customer clicks `Create a token`
- **THEN** the page shows `Write a name of 1 to 50 characters.`
- **AND** the list has 1 item

#### Scenario: Token limit

- **GIVEN** the store has 5 tokens
- **WHEN** a customer opens `/settings/agent-access`
- **THEN** the page shows `You have 5 of 5 tokens. Revoke one to create another.` and no field `Token name`

#### Scenario: Browser refuses the copy

- **GIVEN** the page shows a new token, and `navigator.clipboard.writeText()` rejects with `NotAllowedError`
- **WHEN** the customer clicks `Copy`
- **THEN** the page shows `Cannot copy. Select the text and copy it.`
- **AND** no log line has the text of the token (SEC-10.6)

### Requirement: Revocation of an agent token

The button `Revoke` SHALL ask `Revoke this token? The agent then loses the access.` and then delete the token.

#### Scenario: Customer revokes a token

- **GIVEN** the customer clicked `Revoke` of T1
- **WHEN** the customer clicks `Revoke` in the question
- **THEN** the page shows `You have no tokens.`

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
