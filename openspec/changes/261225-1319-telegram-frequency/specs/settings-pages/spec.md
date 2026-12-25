# Delta for settings-pages

Shared data of the examples (it replaces the line of the notification settings in the purpose):

- The demo store has the notification settings `{ telegramConnected: false, telegramFrequency: 'once_a_day', emailDigest: false }`.

## MODIFIED Requirements

### Requirement: Digest settings

The page `/settings/notifications` SHALL have a form with the frequency in Telegram and the email digest. The email digest SHALL NOT have a choice of the frequency. The button `Save` SHALL save the two values.

#### Scenario: First values of the form

- **WHEN** a customer opens `/settings/notifications`
- **THEN** the checkbox `Send the digest to my email` is not checked
- **AND** the group `Frequency in Telegram` has `2 times a day, after each search`, `1 time a day` and `1 time in 2 days`
- **AND** the frequency `1 time a day` is selected

#### Scenario: Email digest has no frequency

- **WHEN** a customer opens `/settings/notifications`
- **THEN** the page shows `The email digest comes 1 time a day.`
- **AND** the form has only one group of radio buttons, `Frequency in Telegram`

#### Scenario: Customer saves the digest

- **GIVEN** the customer checked `Send the digest to my email` and selected `2 times a day, after each search`
- **WHEN** the customer clicks `Save`
- **THEN** the store has `emailDigest: true` and `telegramFrequency: 'twice_a_day'`
- **AND** a status element shows `The settings are saved.`

#### Scenario: Digest does not save

- **GIVEN** `updateNotificationSettings()` rejects with an `ApiError` of the code `NETWORK_ERROR`, and the customer selected `2 times a day, after each search`
- **WHEN** the customer clicks `Save`
- **THEN** an alert shows `Cannot reach the server. Try again later.`
- **AND** the frequency `2 times a day, after each search` is still selected
