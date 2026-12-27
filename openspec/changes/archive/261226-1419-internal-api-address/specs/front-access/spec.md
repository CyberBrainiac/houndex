# Delta for front-access

Shared data of the examples: the request has a correct session cookie, and the server returns `200` with the data of the demo customer.

## ADDED Requirements

### Requirement: Client IP address of the session request

`getSession()` SHALL send the header `X-Forwarded-For` of the page request with `GET /me`, when its value is exactly one IPv4 or IPv6 address. Else it SHALL send no `X-Forwarded-For`.

#### Scenario: Session request has the client IP address (SEC-09.8)

- **GIVEN** the page request has the header `X-Forwarded-For: 203.0.113.7`
- **WHEN** the code calls `getSession()`
- **THEN** `fetch` gets `GET /me` with the header `X-Forwarded-For: 203.0.113.7`

#### Scenario: List of addresses is not sent (SEC-09.8)

- **GIVEN** the page request has the header `X-Forwarded-For: 198.51.100.1, 203.0.113.7`
- **WHEN** the code calls `getSession()`
- **THEN** `fetch` gets `GET /me` with no header `X-Forwarded-For`

#### Scenario: Missing address is not sent

- **GIVEN** the page request has no header `X-Forwarded-For`
- **WHEN** the code calls `getSession()`
- **THEN** `fetch` gets `GET /me` with no header `X-Forwarded-For`
