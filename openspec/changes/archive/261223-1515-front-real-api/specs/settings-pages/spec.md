# Delta for settings-pages

## MODIFIED Requirements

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
