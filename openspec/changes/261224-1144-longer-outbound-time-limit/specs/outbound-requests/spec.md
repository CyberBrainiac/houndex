# Delta for outbound-requests

## MODIFIED Requirements

### Requirement: Time and size limits

An outbound call SHALL stop after 120 seconds. The time SHALL include the wait for the rate limit, the DNS lookup, all redirects and the body. A response body SHALL be 5 MB or less. The caller SHALL NOT make a limit higher.

#### Scenario: Response of a slow network arrives before the timeout (SEC-08.4)

- **GIVEN** the transport sends the response after 90 seconds
- **WHEN** the code calls `safeFetch('https://jobs.example/jobs')`, and 90 seconds go by
- **THEN** the result has `status: 200`

#### Scenario: Slow response stops at the timeout (SEC-08.4)

- **GIVEN** the transport sends no response
- **WHEN** the code calls `safeFetch('https://jobs.example/jobs')`, and 120 seconds go by
- **THEN** the call fails with `TIMEOUT`

#### Scenario: Large response is refused (SEC-08.4)

- **GIVEN** the transport returns a body of 6 MB
- **WHEN** the code calls `safeFetch('https://jobs.example/jobs')`
- **THEN** the call fails with `RESPONSE_TOO_LARGE`
