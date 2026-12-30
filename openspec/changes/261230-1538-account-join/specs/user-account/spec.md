# Delta for user-account

Shared data of the examples (new lines):

- User A has a password credential for `a@example.com` in the scenarios of "Join of a provider profile and a password account".
- `join` is `{ provider: 'google', providerUserId: 'g-9', email: 'a@example.com', ownsMailbox: true }`.

## ADDED Requirements

### Requirement: Join of a provider profile and a password account

For a new identity with the email of a password credential, `signIn()` SHALL add the identity to this customer when `ownsMailbox` is `true`. It SHALL add one notice email. It SHALL refuse the profile when `ownsMailbox` is `false` or the customer has the role `admin`.

#### Scenario: Identity joins the password account

- **GIVEN** User A has 1 session
- **WHEN** `signIn(join)` runs
- **THEN** the result has the ID of User A and `newAccount: false`
- **AND** `user_identity` has the row (`google`, `g-9`) of User A
- **AND** the password and the session of User A stay
- **AND** the queue `auth-email` has 1 job `{ kind: 'google-added', userId: <ID of User A> }`

#### Scenario: Profile with another mailbox does not join (SEC-04.14)

- **WHEN** `signIn({ ...join, ownsMailbox: false })` runs
- **THEN** it rejects with the error code `PASSWORD_ACCOUNT`
- **AND** `user_identity` and `app_user` have no new row

#### Scenario: Admin account does not join (SEC-04.14)

- **GIVEN** User A has the role `admin`
- **WHEN** `signIn(join)` runs
- **THEN** it rejects with the error code `PASSWORD_ACCOUNT`

#### Scenario: Parallel first sign-ins of the two methods make one customer

- **GIVEN** a checked email flow for `new@gmail.com` with no account
- **WHEN** `POST /auth/set-password` and `signIn()` with `new@gmail.com` and `ownsMailbox: true` run at the same time
- **THEN** `app_user` has 1 row with the email `new@gmail.com`

## MODIFIED Requirements

### Requirement: Customer of a provider profile

`UserAccountService.signIn()` SHALL keep one customer for each pair of provider and provider ID. It SHALL update the email and `last_sign_in_at` at each sign-in. It SHALL NOT change the email of a customer with a password credential. It SHALL save the email in lowercase. It SHALL NOT change the name. It SHALL return the ID and the roles of the customer, and tell if the account is new.

#### Scenario: First sign-in creates the customer

- **WHEN** `signIn(profile)` runs
- **THEN** `app_user` has 1 new row with the email `new@example.com`, an empty name and no role
- **AND** `user_identity` has the row (`google`, `g-1`) of this customer
- **AND** the result is `{ user: { id: <the new ID>, roles: [] }, newAccount: true }`

#### Scenario: Next sign-in updates the customer

- **GIVEN** `signIn(profile)` returned the ID X
- **WHEN** `signIn()` runs with the same provider ID and the email `other@example.com`
- **THEN** the result has the ID X and `newAccount: false`
- **AND** the row X has the email `other@example.com`

#### Scenario: Same email of another identity makes another customer

- **GIVEN** `signIn(profile)` returned the ID X
- **AND** no password credential has the email `new@example.com`
- **WHEN** `signIn()` runs with the provider ID `g-2` and the email `new@example.com`
- **THEN** the result has another ID than X

#### Scenario: Parallel first sign-ins make one customer

- **WHEN** the test runs 5 calls of `signIn(profile)` at the same time with `Promise.all()`
- **THEN** each call resolves with the same ID
- **AND** `app_user` has 1 row

#### Scenario: Email is in lowercase

- **WHEN** `signIn()` runs with the email `New@Example.com`
- **THEN** the row has the email `new@example.com`

#### Scenario: Sign-in keeps the name of the customer

- **GIVEN** `signIn(profile)` made the customer X, and X then wrote the name `Ada`
- **WHEN** `signIn(profile)` runs again
- **THEN** the row X has the name `Ada`

#### Scenario: Email of a password account does not change

- **GIVEN** User A has the identity `g-1` and a password credential for `a@example.com`
- **WHEN** `signIn()` runs with the provider ID `g-1` and the email `other@example.com`
- **THEN** the row of User A has the email `a@example.com`
