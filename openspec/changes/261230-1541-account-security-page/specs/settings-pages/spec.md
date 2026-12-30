# Delta for settings-pages

## ADDED Requirements

### Requirement: Change of the password

The page `/settings` SHALL have the form `Change the password` for a customer with a password. It SHALL send the current and the new password to `PUT /me/password`. A customer with no password SHALL see the text `You sign in with Google.`

#### Scenario: Customer changes the password

- **GIVEN** the customer has a password, and the server returns `204`
- **WHEN** the customer types the current password and a new password of 24 characters, and clicks `Change the password`
- **THEN** the app sends `PUT /me/password` with the 2 passwords
- **AND** the page shows `The password is changed. All other devices are signed out.`, and the 2 fields are empty

#### Scenario: Wrong current password

- **GIVEN** the customer has a password, and the server returns `400` with the code `CURRENT_PASSWORD_WRONG`
- **WHEN** the customer clicks `Change the password`
- **THEN** an alert shows `The current password is wrong.`
- **AND** the app sent 1 request

#### Scenario: Short new password sends nothing

- **GIVEN** the customer has a password
- **WHEN** the customer types a new password of 14 characters and clicks `Change the password`
- **THEN** the page shows `Use 15 to 128 characters.` under the field
- **AND** the app sends no request

#### Scenario: Password managers know the fields (SEC-04.15)

- **GIVEN** the customer has a password
- **WHEN** the customer opens `/settings`
- **THEN** the fields have `autocomplete="current-password"` and `autocomplete="new-password"`

#### Scenario: Customer with only Google has no form

- **GIVEN** the customer has no password
- **WHEN** the customer opens `/settings`
- **THEN** the page shows `You sign in with Google.` and no field `Current password`

### Requirement: Sign-out on all devices

The button `Sign out on all devices` of `/settings` SHALL send `POST /auth/sign-out-all`. It SHALL then clear the React Query cache and end the session of this browser.

#### Scenario: Customer signs out everywhere

- **GIVEN** the server returns `204`, and the React Query cache has data
- **WHEN** the customer clicks `Sign out on all devices`
- **THEN** the app sends `POST /auth/sign-out-all`, and then calls `endSession()`
- **AND** the React Query cache has no data

#### Scenario: Error keeps the session

- **GIVEN** the request rejects with an `ApiError` of the code `NETWORK_ERROR`
- **WHEN** the customer clicks `Sign out on all devices`
- **THEN** an alert shows `Cannot reach the server. Try again later.`
- **AND** the app does not call `endSession()`
