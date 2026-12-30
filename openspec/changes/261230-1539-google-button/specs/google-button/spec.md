# Delta for google-button

Shared data of the examples:

- The unit test renders `<GoogleButton target="/vacancies/5" newAccountTarget="/search-requests/new" remember />` with the mock back app. "The server returns" gives its response.
- The server returns `{ clientId: 'c-1', nonce: 'n-1' }` for the first `POST /auth/google/nonce`, and the nonce `n-2` for the second one.
- "The script loads" means: the test sets a fake `window.google` and sends the event `load` of the script element. "Google gives an ID token" means: the test calls the `callback` of `initialize()` with `{ credential: 'token-1' }`.

## ADDED Requirements

### Requirement: Google button

`GoogleButton` SHALL load the script of Google and show the button of Google with the client ID and the nonce of the back app. After the click, it SHALL send the ID token to `POST /auth/google` and open the target. After an error, it SHALL show a text and get a new nonce.

#### Scenario: Button gets the nonce of the back app

- **WHEN** a person opens the page, and the script loads
- **THEN** the document has 1 script with the address `https://accounts.google.com/gsi/client`
- **AND** `initialize()` gets `client_id: 'c-1'`, `nonce: 'n-1'`, `ux_mode: 'popup'` and `auto_select: false`
- **AND** `renderButton()` gets 1 call

#### Scenario: Customer opens the target

- **GIVEN** the script loaded, and the server returns `200` with `{ newAccount: false }` for `POST /auth/google`
- **WHEN** Google gives an ID token
- **THEN** the app sends `POST /auth/google` with `{ idToken: 'token-1', remember: true }`
- **AND** the browser opens `/vacancies/5`

#### Scenario: New customer opens the first search request

- **GIVEN** the script loaded, and the server returns `200` with `{ newAccount: true }`
- **WHEN** Google gives an ID token
- **THEN** the browser opens `/search-requests/new`

#### Scenario: Refused sign-in gets a new nonce

- **GIVEN** the script loaded, and the server returns `401` with `Google sign-in did not work. Try again.`
- **WHEN** Google gives an ID token
- **THEN** an alert shows `Google sign-in did not work. Try again.`
- **AND** `initialize()` gets a second call with `nonce: 'n-2'`

#### Scenario: Script does not load

- **WHEN** a person opens the page, and no script loads in 5 seconds
- **THEN** the page shows `The Google button did not load. Turn off the ad blocker for this page and try again.`

#### Scenario: Google sign-in is off

- **GIVEN** the server returns `503` for `POST /auth/google/nonce`
- **WHEN** a person opens the page
- **THEN** the page shows `Google sign-in is not available now.`
- **AND** the document has no script of Google

#### Scenario: ID token is not saved in the browser (SEC-04.6)

- **GIVEN** the script loaded
- **WHEN** Google gives an ID token
- **THEN** `localStorage`, `sessionStorage` and the address of the page do not have `token-1`

### Requirement: Choice to remember the session

The page `/sign-in` SHALL have the checkbox `Remember me on this device`, and it SHALL be on at the start. Each sign-in of the page SHALL send its value as `remember`. The page SHALL show the help `Turn it off on a shared computer, and sign out of Google there too.`

#### Scenario: Checkbox is on at the start

- **WHEN** a person opens `/sign-in`
- **THEN** the checkbox `Remember me on this device` is on, and the page shows its help

#### Scenario: Person at a shared computer

- **GIVEN** the script loaded, and the person turned the checkbox off
- **WHEN** Google gives an ID token
- **THEN** the app sends `POST /auth/google` with `{ idToken: 'token-1', remember: false }`
- **AND** `initialize()` gets no second call after the click on the checkbox
