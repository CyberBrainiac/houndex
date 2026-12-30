# Delta for email-sign-in-pages

Shared data of the examples:

- The unit tests render the forms with the mock back app. "The server returns" gives its response.
- "The saved flow" is `{ email: 'new@example.com', checked: false, remember: true }` in `sessionStorage`. "Step 2" is the page with the saved flow `{ email: 'new@example.com', checked: true, remember: true }`.
- The target is `/vacancies/5` for a customer and `/search-requests/new` for a new account.
- "The refused text" is `The code is wrong or too old. Check it or ask for a new code.`

## ADDED Requirements

### Requirement: Form with the email and the password

The form of `/sign-in` SHALL send the email and the password to `POST /auth/sign-in`, and SHALL open the target after `204`. After an error, it SHALL show the message and keep the email.

#### Scenario: Customer signs in

- **GIVEN** the server returns `204`
- **WHEN** the customer types the email and the password, and clicks `Sign in`
- **THEN** the app sends `POST /auth/sign-in` with the email, the password and `remember: true`
- **AND** the browser opens `/vacancies/5`

#### Scenario: Customer at a shared computer

- **GIVEN** the customer turned `Remember me on this device` off
- **WHEN** the customer clicks `Sign in` with the email and the password
- **THEN** the app sends `POST /auth/sign-in` with `remember: false`

#### Scenario: Refused sign-in shows the message

- **GIVEN** the server returns `401` with `Wrong email or password. After many wrong tries, wait 15 minutes or restore the password.`
- **WHEN** the customer clicks `Sign in`
- **THEN** an alert shows this message
- **AND** the field `Email` keeps its text

#### Scenario: Password managers know the fields (SEC-04.15)

- **WHEN** a person opens the form
- **THEN** the field `Email` has `autocomplete="username"`, and the field `Password` has `autocomplete="current-password"`

#### Scenario: Empty field sends nothing

- **WHEN** the customer clicks `Sign in` with an empty password
- **THEN** the page shows `Enter the password.` under the field
- **AND** the app sends no request

### Requirement: Form for the email

The pages `/sign-up` and `/forgot-password` SHALL send the email to `POST /auth/email-code`. After `202`, they SHALL save the email for this tab and open `/set-password` with the same `next`.

#### Scenario: Person asks for a code

- **GIVEN** the server returns `202`
- **WHEN** the person types `new@example.com` on `/sign-up?next=%2Fvacancies%2F5` and clicks `Send the code`
- **THEN** the app sends `POST /auth/email-code` with `{ email: 'new@example.com' }`
- **AND** the app opens `/set-password?next=%2Fvacancies%2F5`

#### Scenario: Wrong email sends nothing

- **WHEN** the person types `new` and clicks `Send the code`
- **THEN** the page shows `Enter an email, for example anna@example.com.` under the field
- **AND** the app sends no request

#### Scenario: Codes are off

- **GIVEN** the server returns `503`
- **WHEN** the person clicks `Send the code`
- **THEN** an alert shows `No email can go out now. Try again later, or continue with Google.`

### Requirement: Text of a code

`parseEmailCode()` SHALL give the 8 digits of a text with spaces and dashes. It SHALL give `null` for each other text. `showEmailCode()` SHALL show 8 digits as 2 groups of 4.

#### Scenario: Each form of a code is accepted

- **WHEN** the code calls `parseEmailCode()` with `12345678`, `1234 5678`, `1234-5678`, `1234 5678` and `1234` with a no-break space and `5678`
- **THEN** each result is `12345678`

#### Scenario: Other texts are no code

- **WHEN** the code calls `parseEmailCode()` with `1234567`, `123456789`, `1234567a` and an empty text
- **THEN** each result is `null`

#### Scenario: Code shows in 2 groups

- **WHEN** the code calls `showEmailCode('01234567')`
- **THEN** the result is `0123 4567`

### Requirement: Step of the code

The page `/set-password` SHALL check the code by itself when the field has 8 digits. It SHALL send one request for each complete code. After `204`, it SHALL show the field for the password. After an error, it SHALL show the message and keep the text.

#### Scenario: Pasted code is checked at once

- **GIVEN** the saved flow, and the server returns `204`
- **WHEN** the person pastes `1234 5678` into `Code from the email`
- **THEN** the app sends 1 `POST /auth/check-code` with `{ code: '12345678' }`
- **AND** the page shows the field `New password`

#### Scenario: Field takes the code of the phone

- **GIVEN** the saved flow
- **WHEN** the person opens `/set-password`
- **THEN** the field has `inputmode="numeric"`, `autocomplete="one-time-code"` and no `maxlength`
- **AND** the page shows `The page checks the code after the last digit.` and `new@example.com`

#### Scenario: Typed code is checked after the last digit

- **GIVEN** the saved flow, and the server returns `204`
- **WHEN** the person types `1234567`, and then `8`
- **THEN** the app sends no request after the 7th digit, and 1 request after the 8th

#### Scenario: Wrong code is sent one time

- **GIVEN** the saved flow, and the server returns `400` with the refused text
- **WHEN** the person pastes `11112222`, deletes the last digit, and types `2`
- **THEN** the app sent 1 request
- **AND** an alert shows the refused text, and the field shows `1111 2222`

#### Scenario: Button sends the code again after a network error

- **GIVEN** the saved flow, and the first request gets no response
- **WHEN** the person pastes `12345678`, and then clicks `Check the code`
- **THEN** the app sent 2 requests with `12345678`

#### Scenario: Letters send nothing

- **GIVEN** the saved flow
- **WHEN** the person types `1234abcd` and clicks `Check the code`
- **THEN** the page shows `The code has 8 digits.` under the field
- **AND** the app sends no request

#### Scenario: Person asks for a new code

- **GIVEN** the saved flow, and 60 seconds after the last send
- **WHEN** the person clicks `Send a new code`
- **THEN** the app sends `POST /auth/email-code` with `{ email: 'new@example.com' }`
- **AND** the page shows `A new code is on its way. The old code does not work now.`
- **AND** the button `Send a new code` is disabled

#### Scenario: Page with no saved flow

- **GIVEN** `sessionStorage` is empty
- **WHEN** the person opens `/set-password`
- **THEN** the page shows `This page needs a code from an email.` with links to `/sign-up` and `/forgot-password`

### Requirement: Step of the password

After a correct code, the page SHALL send the new password to `POST /auth/set-password`. It SHALL open the target of a new account, or ask a customer to sign in. `CODE_REFUSED` SHALL open the step of the code again. The browser storage SHALL NOT have the code or the password.

#### Scenario: New customer is signed in

- **GIVEN** step 2, and the server returns `200` with `{ signedIn: true }`
- **WHEN** the person types a password of 24 characters and clicks `Save the password`
- **THEN** the browser opens `/search-requests/new`
- **AND** `sessionStorage` has no saved flow

#### Scenario: New customer at a shared computer

- **GIVEN** the person turned `Remember me on this device` off on `/sign-up`, and then sent the correct code
- **WHEN** the person clicks `Save the password` with a password of 24 characters
- **THEN** the app sends `POST /auth/set-password` with `remember: false`

#### Scenario: Customer signs in after a restore

- **GIVEN** step 2, and the server returns `200` with `{ signedIn: false }`
- **WHEN** the person clicks `Save the password` with a password of 24 characters
- **THEN** the page shows `The password is changed. Sign in with the new password.` with a link to `/sign-in`

#### Scenario: Short password sends nothing

- **GIVEN** step 2
- **WHEN** the person clicks `Save the password` with a password of 14 characters
- **THEN** the page shows `Use 15 to 128 characters.` under the field
- **AND** the app sends no request

#### Scenario: Stolen password keeps the step

- **GIVEN** step 2, and the server returns `400` with the code `PASSWORD_STOLEN`
- **WHEN** the person clicks `Save the password`
- **THEN** an alert shows `This password is in a list of stolen passwords. Choose another one.`
- **AND** the field `New password` stays

#### Scenario: Time is over

- **GIVEN** step 2, and the server returns `400` with the code `CODE_REFUSED`
- **WHEN** the person clicks `Save the password`
- **THEN** the page shows the field `Code from the email` and an alert with the refused text

#### Scenario: Person looks at the password

- **GIVEN** step 2
- **WHEN** the person clicks `Show the password`
- **THEN** the field `New password` has `type="text"`

#### Scenario: Reload keeps the step

- **GIVEN** the person sent the correct code
- **WHEN** the person loads the page again
- **THEN** the page shows the field `New password`

#### Scenario: Browser saves no secret (SEC-04.6)

- **WHEN** the person sends a correct code and a password
- **THEN** `localStorage` and `sessionStorage` never have the code or the password

#### Scenario: Person makes an account (journey)

- **GIVEN** the mock back app accepts the code `12345678`
- **WHEN** the person types an email on `/sign-up`, clicks `Send the code` and pastes `1234 5678`
- **THEN** the page shows the field `New password` with no click

### Requirement: Line about the terms

The pages `/sign-in` and `/sign-up` SHALL show `By continuing, you agree to the Terms of use and the Privacy policy.` with links to `/terms` and `/privacy`.

#### Scenario: Line has the 2 links

- **GIVEN** no session
- **WHEN** the person opens `/sign-in`, and then `/sign-up`
- **THEN** each page has the line with the links `Terms of use` to `/terms` and `Privacy policy` to `/privacy`
