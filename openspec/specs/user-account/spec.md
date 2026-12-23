# user-account

## Purpose

The system keeps one account for each customer: the email, the name and the roles. An identity links the account to a sign-in provider. A signed-in customer can read the account and delete it with all its data.

Shared data of the examples:

- The database test builds the app with `createTestApp({ verifier })` on the test database. It empties `app_user` before each test.
- "User A" is the `app_user` row with the ID `01900000-0000-7000-8000-00000000000a`, the email `a@example.com`, the name `Ada` and no role. The mock `SessionVerifier` gives this ID.
- "User B" has the ID `01900000-0000-7000-8000-00000000000b` and the email `b@example.com`.
- `profile` is `{ provider: 'google', providerUserId: 'g-1', email: 'new@example.com', name: 'New' }`.

## Requirements

### Requirement: Customer of a provider profile

`UserAccountService.signIn()` SHALL keep one customer for each pair of provider and provider ID. It SHALL update the email, the name and `last_sign_in_at` at each sign-in, and SHALL return the ID and the roles of the customer.

#### Scenario: First sign-in creates the customer

- **WHEN** `signIn(profile)` runs
- **THEN** `app_user` has 1 new row with the email `new@example.com`, the name `New` and no role
- **AND** `user_identity` has the row (`google`, `g-1`) of this customer
- **AND** the result is `{ id: <the new ID>, roles: [] }`

#### Scenario: Next sign-in updates the customer

- **GIVEN** `signIn(profile)` returned the ID X
- **WHEN** `signIn()` runs with the same provider ID and the email `other@example.com`
- **THEN** the result has the ID X
- **AND** the row X has the email `other@example.com`

#### Scenario: Same email of another identity makes another customer

- **GIVEN** `signIn(profile)` returned the ID X
- **WHEN** `signIn()` runs with the provider ID `g-2` and the email `new@example.com`
- **THEN** the result has another ID than X

#### Scenario: Parallel first sign-ins make one customer

- **WHEN** the test runs 5 calls of `signIn(profile)` at the same time with `Promise.all()`
- **THEN** each call resolves with the same ID
- **AND** `app_user` has 1 row

### Requirement: Read the account

`GET /me` SHALL return `200 OK` with the ID, the email, the name, the roles and the creation time of the session user. It SHALL return `401 Unauthorized` with no session or with no customer row.

#### Scenario: Customer reads the account

- **WHEN** User A sends `GET /me`
- **THEN** the back app returns `200 OK`
- **AND** `data` has only the keys `id`, `email`, `name`, `roles` and `createdAt`, with the values of User A

#### Scenario: Anonymous user has no account (SEC-01.3)

- **WHEN** a client with no session sends `GET /me`
- **THEN** the back app returns `401 Unauthorized`

#### Scenario: Session of a deleted account is refused (SEC-10.2)

- **GIVEN** the row of User A is deleted
- **WHEN** User A sends `GET /me`
- **THEN** the back app returns `401 Unauthorized` with the error code `UNAUTHORIZED`

### Requirement: Delete the account

`DELETE /me` SHALL delete the session user and all rows that belong to this user, and SHALL return `204 No Content`. It SHALL NOT change the data of another user.

#### Scenario: Customer deletes the account and its data

- **GIVEN** User A and User B each have one `user_identity` row
- **WHEN** User A sends `DELETE /me`
- **THEN** the back app returns `204 No Content`
- **AND** `app_user` and `user_identity` have only the rows of User B

#### Scenario: Anonymous user cannot delete an account (SEC-01.3)

- **WHEN** a client with no session sends `DELETE /me`
- **THEN** the back app returns `401 Unauthorized`

#### Scenario: Cross-site request cannot delete the account (SEC-01.12)

- **WHEN** User A sends `DELETE /me` with `Sec-Fetch-Site: cross-site`
- **THEN** the back app returns `403 Forbidden`
- **AND** the row of User A exists

#### Scenario: User ID in the query changes nothing (SEC-01.5)

- **WHEN** User A sends `DELETE /me?userId=<ID of User B>`
- **THEN** the row of User B exists
