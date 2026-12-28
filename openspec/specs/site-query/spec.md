# site-query

## Purpose

The system keeps each search of one site as a site query: one site, one keyword and the filters of that site. Equal site queries of different users are one row, so the scraper runs each of them one time in a cycle (MVP-13). The scraper runs a site query while a search request uses it. The seed script pins the test site queries, so the scraper runs them with no search request.

Shared data of the examples:

- `draft` is `{ site: 'dou', keyword: '  Node.JS ', filters: [{ name: 'Exp', value: '1-3' }] }`.
- `normal` is `{ site: 'dou', keyword: 'node.js', filters: [{ name: 'exp', value: '1-3' }] }`.
- A database test uses the test database after `db:deploy`, and empties `site_query` before each test.

## Requirements

### Requirement: Normalized site query

`SiteQueryService.normalize()` SHALL trim the keyword, collapse its spaces and put it in lower case. It SHALL do the same with each filter name and value, sort the filters by name and then by value, and remove equal pairs. It SHALL throw a `SiteQueryError` for a draft out of the limits of `design.md` SQ4. The message SHALL name the wrong field and SHALL NOT have its value.

#### Scenario: Case and spaces are normalized

- **WHEN** `normalize(draft)` runs
- **THEN** the result is `normal`

#### Scenario: Filter order and repeats are normalized

- **WHEN** `normalize()` runs with the filters `[{ name: 'b', value: 'x' }, { name: 'a', value: 'y' }, { name: 'B', value: 'X' }]`
- **THEN** the filters of the result are `[{ name: 'a', value: 'y' }, { name: 'b', value: 'x' }]`

#### Scenario: Long keyword is refused

- **WHEN** `normalize()` runs with a keyword of 61 letters `k`
- **THEN** it throws a `SiteQueryError`
- **AND** the message has `keyword` and does not have `kkk`

#### Scenario: Wrong filter name is refused

- **WHEN** `normalize()` runs with the filter `{ name: 'exp level', value: '1-3' }`
- **THEN** it throws a `SiteQueryError`
- **AND** the message has `filters`

#### Scenario: Too many filters are refused

- **WHEN** `normalize()` runs with 11 filters with different names
- **THEN** it throws a `SiteQueryError`
- **AND** the message has `filters`

### Requirement: Site query hash

The hash of a site query SHALL be the SHA-256 in hex of the canonical JSON of its normalized site, keyword and filters. Two drafts with the same normalized fields SHALL have the same hash.

#### Scenario: Equal drafts have one hash

- **WHEN** `hashOf(normalize(draft))` and `hashOf(normalize(normal))` run
- **THEN** both results are the same string of 64 hex characters

### Requirement: One row for equal site queries

`SiteQueryService.findOrCreate()` SHALL keep one `site_query` row for each hash. It SHALL return the row and `created: true` only when the call made the row.

#### Scenario: Second call gives the same row

- **GIVEN** `findOrCreate(draft)` returned `{ siteQuery: A, created: true }`
- **WHEN** the test calls `findOrCreate(normal)`
- **THEN** the result is `{ siteQuery: A, created: false }`
- **AND** `site_query` has 1 row

#### Scenario: Parallel calls make one row

- **WHEN** the test runs 5 calls of `findOrCreate(draft)` at the same time with `Promise.all()`
- **THEN** each call resolves with the same `id`
- **AND** exactly one call has `created: true`
- **AND** `site_query` has 1 row

### Requirement: Active site queries

`SiteQueryService.listActive(site)` SHALL return the active site queries of the site, ordered by `id`. A site query SHALL be active when `pinned` is `true`, or when one or more search request links with no `ended_at` point to it.

#### Scenario: Only pinned site queries are active

- **GIVEN** `site_query` has the `dou` rows 1 (pinned), 2 (not pinned) and 3 (pinned), and no link
- **WHEN** the test calls `listActive('dou')`
- **THEN** the result has the rows 1 and 3, in this order

#### Scenario: Other sites are not listed

- **GIVEN** `site_query` has the pinned rows 1 (`dou`) and 2 (`djinni`)
- **WHEN** the test calls `listActive('djinni')`
- **THEN** the result has the row 2 only

#### Scenario: Linked site query is active

- **GIVEN** the `dou` rows 1 and 2 are not pinned
- **AND** the row 1 has an active link, and the row 2 has only an ended link
- **WHEN** the test calls `listActive('dou')`
- **THEN** the result has the row 1 only

### Requirement: Pinned test site queries

The seed script (`seedSiteQueries()`) SHALL pin the site queries `node.js`, `react` and `qa`, with no filters, for each value of `Site`. A second run SHALL change no row.

#### Scenario: Seed pins the test site queries

- **GIVEN** `site_query` is empty
- **WHEN** the test runs `seedSiteQueries()` two times
- **THEN** `site_query` has 9 rows, and each row has `pinned: true`
- **AND** each site has the keywords `node.js`, `qa` and `react`
