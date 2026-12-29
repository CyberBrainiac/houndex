# scrape-watch

## Purpose

An outside service asks after each scheduled cycle if it finished, and it tells the developer when it did not. It works also when the worker or the server is down.

Shared data of the examples:

- The database test builds the app with `createTestApp()` on the test database. The requests have no session.
- `SCRAPER_SITES` is `djinni,dou`. `now` is 2026-12-29T09:17:00Z (11:17 in Kyiv).
- The cycle 5 has the `slot` 2026-12-29T08:00:00Z (10:00 in Kyiv).
- `scripts/ci-config.test.mjs` (`node:test`) reads `.github/workflows/scrape-watch.yml`.

## Requirements

### Requirement: Last due cycle

`lastDueSlot(now)` SHALL give the latest 10:00 or 18:00 of Kyiv time that is more than 50 minutes before `now`.

#### Scenario: Cycle after its deadline is due

- **WHEN** `lastDueSlot()` runs with 2026-12-29T09:17:00Z, and with 2026-12-29T17:17:00Z
- **THEN** the results are 2026-12-29T08:00:00Z and 2026-12-29T16:00:00Z

#### Scenario: Cycle before its deadline is not due

- **WHEN** `lastDueSlot()` runs with 2026-12-29T08:40:00Z
- **THEN** the result is 2026-12-28T16:00:00Z

#### Scenario: Summer time

- **WHEN** `lastDueSlot()` runs with 2027-07-01T09:17:00Z
- **THEN** the result is 2027-07-01T07:00:00Z

### Requirement: Health of the scheduled cycle

`GET /health/scrape` SHALL return `200 OK` with `{ status: 'ok' }` when the due cycle has a row and each enabled site has a `done` or `blocked` run in it. Else it SHALL return `503 Service Unavailable` with the error code `SERVICE_UNAVAILABLE`. The route SHALL need no session.

#### Scenario: Finished cycle is healthy (SEC-01.3)

- **GIVEN** the cycle 5 has a `done` run of `djinni` and a `blocked` run of `dou`
- **WHEN** a client with no session sends `GET /health/scrape` at `now`
- **THEN** the back app returns `200 OK`
- **AND** `data` is `{ status: 'ok' }`

#### Scenario: Missing cycle is not healthy

- **GIVEN** the latest row of `scrape_cycle` has the `slot` 2026-12-28T16:00:00Z, and its runs are `done`
- **WHEN** a client sends `GET /health/scrape` at `now`
- **THEN** the back app returns `503 Service Unavailable` with the error code `SERVICE_UNAVAILABLE`

#### Scenario: Site with only failed runs is not healthy

- **GIVEN** the cycle 5 has a `done` run of `djinni` and a `failed` run of `dou`
- **WHEN** a client sends `GET /health/scrape` at `now`
- **THEN** the back app returns `503 Service Unavailable`

#### Scenario: Retry makes the cycle healthy

- **GIVEN** the cycle 5 has a `done` run of `djinni`, a `failed` run of `dou` and then a `done` run of `dou`
- **WHEN** a client sends `GET /health/scrape` at `now`
- **THEN** the back app returns `200 OK`

#### Scenario: Answer has no details (SEC-05.5)

- **GIVEN** the `dou` run of the cycle 5 is `failed` with `error_kind` `network` and `error_message` `reset by peer`
- **WHEN** a client sends `GET /health/scrape` at `now`
- **THEN** the body has no `dou`, no `network` and no `reset by peer`

### Requirement: Scheduled check of the scraper

The workflow `scrape-watch.yml` SHALL call `https://houndex.online/backend/health/scrape` at 09:17 and 17:17 UTC each day, and after a start by hand. It SHALL fail when the answer is not a success after 3 retries. It SHALL have no permission and no secret.

#### Scenario: Workflow runs after each cycle

- **WHEN** the test reads the events of `scrape-watch.yml`
- **THEN** they are `schedule` with the cron `17 9,17 * * *`, and `workflow_dispatch`

#### Scenario: Bad answer fails the workflow

- **WHEN** the test reads the step of `scrape-watch.yml`
- **THEN** it calls `https://houndex.online/backend/health/scrape` with `curl` and the options `--fail` and `--retry 3`

#### Scenario: Workflow has no rights (SEC-06.8)

- **WHEN** the test reads `scrape-watch.yml`
- **THEN** `permissions` is `{}`
- **AND** the text has no `secrets.` and no `uses:`
