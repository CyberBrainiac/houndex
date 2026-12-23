# settings-pages

## Purpose

A customer sees the account, sets the notifications and controls the tokens of the AI agents.

Shared data of the examples:

- "The demo customer" is the shared data of the capability `front-access`.
- The demo store has the notification settings `{ telegramConnected: false, emailDigest: false, frequency: 'once_a_day' }`.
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

The page `/settings/notifications` SHALL show if Telegram is connected, and SHALL let the customer connect and disconnect it.

#### Scenario: Customer connects Telegram

- **GIVEN** the customer opened `/settings/notifications`, and the page shows `Telegram is not connected.`
- **WHEN** the customer clicks `Connect Telegram`
- **THEN** the page shows `Telegram is connected. The bot sends the new vacancies to you.` and the button `Disconnect Telegram`

#### Scenario: Customer disconnects Telegram

- **GIVEN** the store has `telegramConnected: true`
- **WHEN** the customer opens the page and clicks `Disconnect Telegram`
- **THEN** the page shows `Telegram is not connected.`

### Requirement: Digest settings

The page `/settings/notifications` SHALL have a form with the email digest and the frequency. The button `Save` SHALL save the two values.

#### Scenario: First values of the form

- **WHEN** a customer opens `/settings/notifications`
- **THEN** the checkbox `Send the digest to my email` is not checked
- **AND** the frequency `1 time a day` is selected

#### Scenario: Customer saves the digest

- **GIVEN** the customer checked `Send the digest to my email` and selected `2 times a day`
- **WHEN** the customer clicks `Save`
- **THEN** the store has `emailDigest: true` and `frequency: 'twice_a_day'`
- **AND** a status element shows `The settings are saved.`

#### Scenario: Digest does not save

- **GIVEN** `updateNotificationSettings()` rejects with an `ApiError` of the code `NETWORK_ERROR`, and the customer selected `2 times a day`
- **WHEN** the customer clicks `Save`
- **THEN** an alert shows `Cannot reach the server. Try again later.`
- **AND** the frequency `2 times a day` is still selected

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
