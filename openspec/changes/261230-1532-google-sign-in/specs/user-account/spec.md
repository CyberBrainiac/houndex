# Delta for user-account

Shared data of the examples (this line replaces the line of the spec):

- `profile` is `{ provider: 'google', providerUserId: 'g-1', email: 'new@example.com' }`.

## MODIFIED Requirements

### Requirement: Customer of a provider profile

`UserAccountService.signIn()` SHALL keep one customer for each pair of provider and provider ID. It SHALL update the email and `last_sign_in_at` at each sign-in. It SHALL save the email in lowercase. It SHALL NOT change the name. It SHALL return the ID and the roles of the customer, and tell if the account is new.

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
