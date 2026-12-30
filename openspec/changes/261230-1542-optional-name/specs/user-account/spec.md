# Delta for user-account

## ADDED Requirements

### Requirement: Change the name

`PUT /me/name` with `{ name }` SHALL save the name of the session user with no spaces around it. It SHALL return `204`. An empty name SHALL be correct. A name SHALL have 100 characters at most and no control character.

#### Scenario: Customer writes a name

- **WHEN** User A sends `PUT /me/name` with `{ name: ' Ada Lovelace ' }`
- **THEN** the back app returns `204`
- **AND** `GET /me` of User A returns the name `Ada Lovelace`

#### Scenario: Customer deletes the name

- **WHEN** User A sends `PUT /me/name` with `{ name: '' }`
- **THEN** the back app returns `204`
- **AND** `GET /me` of User A returns an empty name

#### Scenario: Wrong name is refused (SEC-02.1)

- **WHEN** User A sends `PUT /me/name` with `{}`, with a name of 101 characters and with a name with a line break
- **THEN** each response is `400`
- **AND** the name of User A is `Ada`

#### Scenario: Anonymous user cannot change a name (SEC-01.3)

- **WHEN** a client with no session sends `PUT /me/name`
- **THEN** the back app returns `401`

#### Scenario: Name of another customer does not change (SEC-01.5)

- **WHEN** User A sends `PUT /me/name` with `{ name: 'Eve', userId: '<ID of User B>' }`
- **THEN** the back app returns `400`
- **AND** the names of User A and User B do not change

#### Scenario: Another site cannot change the name (SEC-01.12)

- **WHEN** User A sends `PUT /me/name` with `Sec-Fetch-Site: cross-site`
- **THEN** the back app returns `403`
