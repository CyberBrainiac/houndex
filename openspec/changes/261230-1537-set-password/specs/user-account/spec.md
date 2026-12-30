# Delta for user-account

## MODIFIED Requirements

### Requirement: Read the account

`GET /me` SHALL return `200 OK` with the ID, the email, the name, the roles and the creation time of the session user. The field `hasPassword` SHALL tell if the customer has a password credential. It SHALL return `401 Unauthorized` with no session or with no customer row.

#### Scenario: Customer reads the account

- **WHEN** User A sends `GET /me`
- **THEN** the back app returns `200 OK`
- **AND** `data` has only the keys `id`, `email`, `name`, `roles`, `createdAt` and `hasPassword`, with the values of User A

#### Scenario: Anonymous user has no account (SEC-01.3)

- **WHEN** a client with no session sends `GET /me`
- **THEN** the back app returns `401 Unauthorized`

#### Scenario: Session of a deleted account is refused (SEC-10.2)

- **GIVEN** the row of User A is deleted
- **WHEN** User A sends `GET /me`
- **THEN** the back app returns `401 Unauthorized` with the error code `UNAUTHORIZED`

#### Scenario: Account tells if it has a password

- **GIVEN** User A has a password credential, and User B has none
- **WHEN** User A and User B send `GET /me`
- **THEN** `hasPassword` is `true` for User A and `false` for User B
- **AND** no response has the hash of the password
