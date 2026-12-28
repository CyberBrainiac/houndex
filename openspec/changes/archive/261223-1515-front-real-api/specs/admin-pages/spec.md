# Delta for admin-pages

## ADDED Requirements

### Requirement: Request of the scrape status

`getScrapeStatus()` SHALL send `GET /admin/scrape-status` and SHALL give the data of the response.

#### Scenario: Page asks the back app for the status

- **GIVEN** the server returns `200` with the test status for `GET /admin/scrape-status`
- **WHEN** an admin opens `/admin/scrape-status`
- **THEN** the page shows the row `Djinni` with `Running`

#### Scenario: Back app refuses the status (SEC-01.4)

- **GIVEN** the server returns `403 Forbidden` with the error code `FORBIDDEN`
- **WHEN** the page loads the status
- **THEN** the page shows an error block and no table
