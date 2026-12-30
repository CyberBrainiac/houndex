# Delta for settings-pages

## ADDED Requirements

### Requirement: Name of the customer

The field `Name (optional)` of `/settings` SHALL save its text with `PUT /me/name` after a click on `Save the name`. The page SHALL then show the new name in the header.

#### Scenario: Customer saves a name

- **GIVEN** the server returns `204`
- **WHEN** the customer types `Ada` and clicks `Save the name`
- **THEN** the app sends `PUT /me/name` with `{ name: 'Ada' }`
- **AND** the page shows `The name is saved.` and loads the session again

#### Scenario: Customer clears the name

- **GIVEN** the server returns `204`
- **WHEN** the customer clears the field and clicks `Save the name`
- **THEN** the app sends `PUT /me/name` with `{ name: '' }`

#### Scenario: Name is not saved after an error

- **GIVEN** the request rejects with an `ApiError` of the code `NETWORK_ERROR`
- **WHEN** the customer types `Ada` and clicks `Save the name`
- **THEN** an alert shows `Cannot reach the server. Try again later.`, and the field keeps `Ada`

## MODIFIED Requirements

### Requirement: Account page

The page `/settings` SHALL show the email of the session and the field `Name (optional)` with the name. The button `Delete the account` SHALL ask a second time, and then delete the account with `DELETE /me` and end the session.

#### Scenario: Data of the account

- **GIVEN** the session of the demo customer
- **WHEN** the customer opens `/settings`
- **THEN** the page shows `Email: customer@demo.example`
- **AND** the field `Name (optional)` has the text `Demo customer`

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
