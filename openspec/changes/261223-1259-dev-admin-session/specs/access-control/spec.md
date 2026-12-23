# Delta for access-control

Shared data of the examples:

For the requirement "Admin session in development":

- `token` is a text of 43 characters that the test makes. The env has `DEV_ADMIN_TOKEN=<token>` and `NODE_ENV=development`, unless a scenario says other.
- The `http` test builds the app with `createTestApp({ controllers: [ProbeController] })`, with no `verifier`.
- "The development admin" is `{ id: '00000000-0000-0000-0000-000000000000', roles: ['admin'] }`.

## ADDED Requirements

### Requirement: Admin session in development

In development with `DEV_ADMIN_TOKEN`, the back app SHALL give the session of the development admin to a request with `Authorization: Bearer <DEV_ADMIN_TOKEN>`. Each other request SHALL have no session. Outside development, or with no `DEV_ADMIN_TOKEN`, no request SHALL have a session.

#### Scenario: Verifier gives the development admin

- **WHEN** `DevAdminVerifier.verify()` gets a request with `Authorization: Bearer <token>`
- **THEN** it returns the development admin

#### Scenario: Token opens an admin route in development

- **WHEN** the client sends `GET /probe/admin` with `Authorization: Bearer <token>`
- **THEN** the back app returns `200 OK`

#### Scenario: Wrong token has no session (SEC-01.3)

- **WHEN** the client sends `GET /probe/admin` with no `Authorization`, then with another token of 43 characters, then with a token of 5 characters, then with `Basic <token>`
- **THEN** each response is `401 Unauthorized` with the error code `UNAUTHORIZED`

#### Scenario: Token has no effect outside development (SEC-01.3)

- **GIVEN** `NODE_ENV=production`
- **WHEN** the client sends `GET /probe/admin` with `Authorization: Bearer <token>`
- **THEN** the back app returns `401 Unauthorized`

#### Scenario: No token variable gives no session (SEC-10.2)

- **GIVEN** the env has no `DEV_ADMIN_TOKEN`
- **WHEN** the client sends `GET /probe/admin` with `Authorization: Bearer undefined`
- **THEN** the back app returns `401 Unauthorized`
