# Delta for settings-pages

## MODIFIED Requirements

### Requirement: Telegram frequency

The part `Telegram` of `/settings/notifications` SHALL have a form with the frequency of the messages in Telegram. The button `Save the frequency` SHALL save the value in the demo store.

#### Scenario: First value of the frequency

- **WHEN** a customer opens `/settings/notifications`
- **THEN** the group `Frequency in Telegram` has `2 times a day, after each search`, `1 time a day` and `1 time in 2 days`
- **AND** the frequency `1 time a day` is selected

#### Scenario: Customer saves the frequency

- **GIVEN** the customer selected `2 times a day, after each search`
- **WHEN** the customer clicks `Save the frequency`
- **THEN** the store has `frequency: 'twice_a_day'`
- **AND** a status element shows `The settings are saved.`

#### Scenario: Frequency does not save

- **GIVEN** `updateTelegramFrequency()` rejects with an `ApiError` of the code `NETWORK_ERROR`, and the customer selected `2 times a day, after each search`
- **WHEN** the customer clicks `Save the frequency`
- **THEN** an alert shows `Cannot reach the server. Try again later.`
- **AND** the frequency `2 times a day, after each search` is still selected
