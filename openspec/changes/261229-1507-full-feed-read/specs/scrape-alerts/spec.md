# Delta for scrape-alerts

## MODIFIED Requirements

### Requirement: Alerts at the end of a run

`ScrapeSiteJob` SHALL send the event of change `261217-1355` `design.md` §3 that fits the end of a run, and no event for other run ends. A failed send SHALL NOT change the end of the run.

#### Scenario: Blocked run sends site.blocked

- **GIVEN** the runner returns `{ outcome: 'blocked', errorKind: 'block' }` for the site query 2
- **WHEN** the cycle job of `dou` runs
- **THEN** the fake `ALERT_PORT` gets 1 event with `type` `site.blocked`, `site` `dou` and the `cycleId` and `runId` of the run

#### Scenario: Layout error sends parser.layout_changed

- **GIVEN** the runner throws a `ScrapeError` with `kind: 'layout'` for the site query 2
- **WHEN** the cycle job of `dou` runs
- **THEN** the fake `ALERT_PORT` gets 1 event with `type` `parser.layout_changed` and `details.siteQueryId` 2
- **AND** the job rejects

#### Scenario: Network error sends no alert

- **GIVEN** the runner throws a `ScrapeError` with `kind: 'network'`
- **WHEN** the cycle job of `dou` runs
- **THEN** the fake `ALERT_PORT` gets no event

#### Scenario: Empty cycle after a good one sends cycle.degraded

- **GIVEN** the last earlier `done` cycle run of `dou` has `found: 40`
- **AND** the runner returns `done` with `found: 0` for each site query
- **WHEN** the cycle job of `dou` runs
- **THEN** the fake `ALERT_PORT` gets 1 event with `type` `cycle.degraded`, `level` `warning` and `details.previousFound` 40

#### Scenario: Empty retry run of a good cycle sends nothing

- **GIVEN** the last earlier `done` cycle run of `dou` has `found: 40`
- **AND** a `failed` run of `dou` in the cycle has `found: 12` and a `done` row for the site queries 1 and 2
- **AND** the runner returns `done` with `found: 0` for the site query 3
- **WHEN** the cycle job of `dou` runs
- **THEN** the fake `ALERT_PORT` gets no event

#### Scenario: Failed alert does not fail the job

- **GIVEN** the fake `ALERT_PORT` rejects each event
- **AND** the runner returns `{ outcome: 'blocked', errorKind: 'block' }` for the site query 2
- **WHEN** the cycle job of `dou` runs
- **THEN** the job resolves, and the run has the status `blocked`

#### Scenario: First empty cycle sends nothing

- **GIVEN** `dou` has no earlier `done` cycle run
- **AND** the runner returns `done` with `found: 0` for each site query
- **WHEN** the cycle job of `dou` runs
- **THEN** the fake `ALERT_PORT` gets no event

#### Scenario: Empty feed after a good cycle sends cycle.degraded

- **GIVEN** the last earlier `done` cycle run of `happymonday` has `found: 239`
- **AND** `prepare()` of the runner returns `done` with `found: 0`, and each site query returns `done` with `found: 20`
- **WHEN** the cycle job of `happymonday` runs
- **THEN** the fake `ALERT_PORT` gets 1 event with `type` `cycle.degraded`, `site` `happymonday` and `details.previousFound` 239
