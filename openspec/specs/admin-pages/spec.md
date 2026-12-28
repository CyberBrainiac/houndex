# admin-pages

## Purpose

An admin sees the state of the vacancy scraping for each site.

Shared data of the examples:

- "The test status" has the cycle `{ id: 7, startedAt: '2026-12-22T16:00:00Z', deadlineAt: '2026-12-22T16:50:00Z', state: 'running' }` and 2 sites.
- The site `djinni` has the state `running`, 2 of 3 queries, the keyword `react`, 40 found and 5 new. It has the start `2026-12-22T16:00:00Z`, 245 seconds and no error.
- The site `dou` has the state `idle`, and each other field is `null`.

## Requirements

### Requirement: Scrape status page

The page `/admin/scrape-status` SHALL show the start and the state of the last cycle, and one table row for each site.

#### Scenario: Cycle and sites

- **GIVEN** `getScrapeStatus()` gives the test status
- **WHEN** an admin opens `/admin/scrape-status`
- **THEN** the page shows `Last cycle: 22 Dec 2026, 18:00. State: Running.`
- **AND** the row `Djinni` has `Running`, `2 of 3`, `react`, `40`, `5`, `22 Dec 2026, 18:00`, `4 min 5 s` and `–`
- **AND** the row `DOU` has `No run yet`, and `–` in each other cell

#### Scenario: No cycle yet

- **GIVEN** `getScrapeStatus()` gives `cycle: null`
- **WHEN** an admin opens `/admin/scrape-status`
- **THEN** the page shows `No cycle yet.`

#### Scenario: Site with an error

- **GIVEN** the site `dou` has the state `blocked` and the error kind `block`
- **WHEN** an admin opens `/admin/scrape-status`
- **THEN** the row `DOU` has `Blocked by the site` and `block`

### Requirement: New load of the scrape status

The page SHALL load the status again each 30 seconds and after a click on `Load again`. A failed load SHALL keep the old data on the page.

#### Scenario: Page loads the status again

- **GIVEN** the page shows the test status
- **WHEN** 30 seconds pass
- **THEN** the app calls `getScrapeStatus()` a second time

#### Scenario: Admin loads the status again

- **GIVEN** the page shows the test status
- **WHEN** the admin clicks `Load again`
- **THEN** the app calls `getScrapeStatus()` a second time

#### Scenario: Later load fails

- **GIVEN** the page shows the test status, and the next `getScrapeStatus()` rejects with an `ApiError` of the code `NETWORK_ERROR`
- **WHEN** the admin clicks `Load again`
- **THEN** the page shows an error block with `Cannot reach the server. Try again later.`
- **AND** the page still shows the row `Djinni`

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
