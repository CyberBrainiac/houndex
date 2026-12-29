# Delta for scrape-engine

## MODIFIED Requirements

### Requirement: Feed mode

For a `feed` adapter, `prepare()` SHALL read the feed pages one after another and give the drafts to the sink with no site query. It SHALL stop only when there is no next cursor, or when the next request URL was requested before. In a cycle run, it SHALL send `since: null`. In a query run, it SHALL send `since` = the `started_at` of the last `done` run of the site minus 10 minutes. `run(siteQuery)` SHALL send no request and SHALL return the result of `matchFeed()`, with `newSince` = the time when `prepare()` started.

#### Scenario: Cycle run reads the whole feed

- **GIVEN** a `feed` test adapter, a run with a `cycleId`, and the last `done` run of the site started at 2026-12-17T08:00:00Z
- **WHEN** the session calls `prepare()`
- **THEN** the first feed request has no `since`
- **AND** the sink gets the drafts with the site query `null`

#### Scenario: Prepare reads the feed since the last run

- **GIVEN** a `feed` test adapter, a run with `cycleId: null`, and the last `done` run of the site started at 2026-12-17T08:00:00Z
- **WHEN** the session calls `prepare()`
- **THEN** the first feed request has `since` 2026-12-17T07:50:00Z
- **AND** the sink gets the drafts with the site query `null`

#### Scenario: Unchanged feed page does not stop the read

- **GIVEN** the site has an earlier `done` run, and the sink saves each draft of feed page 1 as `unchanged`
- **AND** page 1 has `next: 'p2'`, and page 2 has 1 new card and `next: null`
- **WHEN** the session calls `prepare()`
- **THEN** the fake `safeFetch()` gets the requests of page 1 and page 2
- **AND** the result has `newCount: 1`

#### Scenario: Feed page with only old cards does not stop the read

- **GIVEN** feed page 1 has only old cards and `next: 'p2'`, and page 2 has 1 fresh card and `next: null`
- **WHEN** the session calls `prepare()`
- **THEN** the fake `safeFetch()` gets the requests of page 1 and page 2

#### Scenario: Feed site query matches locally

- **GIVEN** `prepare()` of the session started at 2026-12-17T10:00:00Z, and `matchFeed()` returns `{ found: 4, newCount: 1 }`
- **WHEN** the session runs a site query of the feed adapter
- **THEN** the fake `safeFetch()` gets no request
- **AND** `matchFeed()` gets `newSince` 2026-12-17T10:00:00Z
- **AND** the result is `{ outcome: 'done', totals: { pages: 0, requests: 0, found: 4, newCount: 1 } }`
