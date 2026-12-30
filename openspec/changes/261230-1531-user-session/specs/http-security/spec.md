# Delta for http-security

## ADDED Requirements

### Requirement: No saved copy of a response

Each response of the back app SHALL have the header `Cache-Control: no-store`.

#### Scenario: Browser and proxies save no response

- **WHEN** the client sends `GET /`, `GET /me` with no session, and `GET /unknown`
- **THEN** each response has `Cache-Control: no-store`
