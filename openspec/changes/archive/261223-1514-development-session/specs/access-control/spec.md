# Delta for access-control

Shared data of the examples:

For the requirement "Admin session in development" (this text replaces the text of the spec):

- `token` is a text of 43 characters that the test makes. The env has `DEV_ADMIN_TOKEN=<token>` and `NODE_ENV=development`, unless a scenario says other.
- The `http` test builds the app with `createTestApp({ controllers: [ProbeController] })`, with no `verifier`. A scenario with an account is a database test, and `app_user` is empty before each test.
- "The development admin" is `{ id: '00000000-0000-0000-0000-000000000000', roles: ['admin'] }`.
- "The session cookie" is `__Host-session=<token>`.

## MODIFIED Requirements

### Requirement: Admin session in development

In development with `DEV_ADMIN_TOKEN`, the back app SHALL give the session of the development admin to a request with the token. The token SHALL be in `Authorization: Bearer <DEV_ADMIN_TOKEN>` or in the cookie `__Host-session`. It SHALL add the account of the development admin when `app_user` has no row for it. Each other request SHALL have no session. Outside development, or with no `DEV_ADMIN_TOKEN`, no request SHALL have a session.

#### Scenario: Verifier gives the development admin

- **WHEN** `DevAdminVerifier.verify()` gets a request with `Authorization: Bearer <token>`
- **THEN** it returns the development admin

#### Scenario: Cookie gives the development admin

- **WHEN** `DevAdminVerifier.verify()` gets a request with the header `Cookie: theme=dark; __Host-session=<token>`
- **THEN** it returns the development admin

#### Scenario: Token opens an admin route in development

- **WHEN** the client sends `GET /probe/admin` with `Authorization: Bearer <token>`
- **THEN** the back app returns `200 OK`

#### Scenario: Development admin has an account

- **WHEN** the client sends `GET /me` with the session cookie 2 times
- **THEN** each response is `200 OK` with the name `Developer`, the email `developer@houndex.example` and the roles `['admin']`
- **AND** `app_user` has 1 row

#### Scenario: Account comes back after its deletion

- **GIVEN** the client sent `DELETE /me` with the session cookie
- **WHEN** the client sends `GET /me` with the session cookie
- **THEN** the back app returns `200 OK`

#### Scenario: Wrong token has no session (SEC-01.3)

- **WHEN** the client sends `GET /probe/admin` with no `Authorization`, then with another token of 43 characters, then with a token of 5 characters, then with `Basic <token>`
- **THEN** each response is `401 Unauthorized` with the error code `UNAUTHORIZED`

#### Scenario: Wrong cookie has no session (SEC-01.3)

- **WHEN** the client sends `GET /probe/admin` with the cookie `__Host-session=<another token of 43 characters>`, and then with the cookie `other=<token>`
- **THEN** each response is `401 Unauthorized` with the error code `UNAUTHORIZED`

#### Scenario: Cross-site request with the cookie is refused (SEC-01.12)

- **WHEN** the client sends `POST /search-requests` with the session cookie, a JSON body and `crossSite()`
- **THEN** the back app returns `403 Forbidden`

#### Scenario: Token has no effect outside development (SEC-01.3)

- **GIVEN** `NODE_ENV=production`
- **WHEN** the client sends `GET /probe/admin` with `Authorization: Bearer <token>`, and then with the session cookie
- **THEN** each response is `401 Unauthorized`

#### Scenario: No token variable gives no session (SEC-10.2)

- **GIVEN** the env has no `DEV_ADMIN_TOKEN`
- **WHEN** the client sends `GET /probe/admin` with `Authorization: Bearer undefined`, and then with the cookie `__Host-session=undefined`
- **THEN** each response is `401 Unauthorized`
