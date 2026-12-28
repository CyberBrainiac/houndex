# scrape-errors

## Purpose

The scraper tells what each response of a site means: data, a missing page, an overload, a server error or a block. It retries only the errors that a retry can fix, with a retry budget for each run, slows down after an overload, and never retries a block. It saves the page of a block or a layout change as a snapshot.

Shared data of the examples:

- `list` is `{ kind: 'list', contentTypes: ['text/html'] }`. `detail` is `{ kind: 'detail', contentTypes: ['text/html'] }`.
- `res(status, headers, body, url)` makes a `SafeResponse` with `Content-Type: text/html` unless the headers say other. The default URL is `https://jobs.example/list`.
- A unit test of `ScrapeFetcher` gives it a fake `safeFetch()`, the fake timers of Vitest and a jitter factor of 1.
- A database test of `SnapshotService` uses a run R of `dou` in the cycle C (change `261217-1325`).

## Requirements

### Requirement: Block response

`classifyResponse()` SHALL give a `ScrapeError` with `kind: 'block'` for a response with the signs of row 1 of `design.md` §3. It SHALL check these signs before each other check.

#### Scenario: Status 403 is a block

- **WHEN** `classifyResponse(res(403), list)` runs
- **THEN** the result is a `ScrapeError` with `kind: 'block'`

#### Scenario: Challenge page with status 200 is a block

- **WHEN** `classifyResponse(res(200, {}, '<title>Just a moment...</title>'), list)` runs
- **THEN** the result is a `ScrapeError` with `kind: 'block'`

#### Scenario: Redirect to a login page is a block

- **WHEN** `classifyResponse(res(200, {}, '<html></html>', 'https://jobs.example/login?next=/list'), list)` runs
- **THEN** the result is a `ScrapeError` with `kind: 'block'`

#### Scenario: Block sign of the adapter is a block

- **GIVEN** `detectBlock()` of the adapter returns `true`
- **WHEN** `classifyResponse(res(200), { ...list, detectBlock })` runs
- **THEN** the result is a `ScrapeError` with `kind: 'block'`

### Requirement: Status classes

`classifyResponse()` SHALL give the class of rows 2 to 6 of `design.md` §3 for the status of the response.

#### Scenario: Status 429 is an overload with its wait

- **WHEN** `classifyResponse(res(429, { 'retry-after': '60' }), list)` runs
- **THEN** the result is a `ScrapeError` with `kind: 'overload'` and `retryAfterMs: 60000`

#### Scenario: Status 502 is a server error

- **WHEN** `classifyResponse(res(502), list)` runs
- **THEN** the result is a `ScrapeError` with `kind: 'server'`

#### Scenario: Missing result page is list-not-found

- **WHEN** `classifyResponse(res(404), list)` runs
- **THEN** the result is a `ScrapeError` with `kind: 'list-not-found'`

#### Scenario: Missing vacancy page is not found

- **WHEN** `classifyResponse(res(410), detail)` runs
- **THEN** the result is `{ class: 'notFound' }`

#### Scenario: Other status is unexpected

- **WHEN** `classifyResponse(res(418), list)` runs
- **THEN** the result is a `ScrapeError` with `kind: 'unexpected'`

### Requirement: Content type check

`classifyResponse()` SHALL give a `ScrapeError` with `kind: 'type'` for a `2xx` response whose media type is not in `expect.contentTypes`.

#### Scenario: Wrong content type is refused

- **WHEN** `classifyResponse(res(200, { 'content-type': 'text/html; charset=utf-8' }), { kind: 'list', contentTypes: ['application/json'] })` runs
- **THEN** the result is a `ScrapeError` with `kind: 'type'`

### Requirement: Errors of the request

`toScrapeError(error)` SHALL change an error of `safeFetch()` to a `ScrapeError` with the kind of `design.md` §4. It SHALL return the abort reason of the run signal with no change.

#### Scenario: Timeout is a network error

- **WHEN** `toScrapeError(new OutboundRequestError('TIMEOUT', 'jobs.example'))` runs
- **THEN** the result is a `ScrapeError` with `kind: 'network'`

#### Scenario: Connection reset is a network error

- **WHEN** `toScrapeError()` runs with an error that has `code: 'ECONNRESET'`
- **THEN** the result is a `ScrapeError` with `kind: 'network'`

#### Scenario: Redirect to another host is unexpected

- **WHEN** `toScrapeError(new OutboundRequestError('HOST_NOT_ALLOWED', 'evil.example'))` runs
- **THEN** the result is a `ScrapeError` with `kind: 'unexpected'`

### Requirement: Request retries

`ScrapeFetcher.fetch()` SHALL retry a `network` or `server` error after 2, 8 and 30 seconds, and an `overload` after its `Retry-After` wait (default 60 seconds, at most 300 seconds). It SHALL NOT retry another kind. It SHALL stop a wait at once when the run signal aborts.

#### Scenario: Network error is retried after 2 seconds

- **GIVEN** the fake `safeFetch()` throws `ECONNRESET` one time, then returns `res(200)`
- **WHEN** `fetch()` runs
- **THEN** the fake is called 2 times, and the second call starts 2000 ms after the first
- **AND** the result is the response with status 200

#### Scenario: Network error stops after 3 retries

- **GIVEN** the fake `safeFetch()` throws `ECONNRESET` each time
- **WHEN** `fetch()` runs
- **THEN** the fake is called 4 times, with waits of 2000, 8000 and 30000 ms
- **AND** `fetch()` rejects with a `ScrapeError` with `kind: 'network'`

#### Scenario: Overload waits for Retry-After

- **GIVEN** the fake returns `res(429, { 'retry-after': '5' })` one time, then `res(200)`
- **WHEN** `fetch()` runs
- **THEN** the second call starts 5000 ms after the first

#### Scenario: Block is not retried

- **GIVEN** the fake returns `res(403)`
- **WHEN** `fetch()` runs
- **THEN** the fake is called 1 time
- **AND** `fetch()` rejects with a `ScrapeError` with `kind: 'block'`

#### Scenario: Abort stops a retry wait

- **GIVEN** the fake throws `ECONNRESET` each time
- **WHEN** the run signal aborts 1000 ms into the wait of 2000 ms
- **THEN** `fetch()` rejects with the abort reason at 1000 ms
- **AND** the fake is called 1 time

### Requirement: Retry budget

One `ScrapeFetcher` SHALL allow 20 retries in all. When the budget is empty, `fetch()` SHALL reject on the next retryable error with no wait.

#### Scenario: Empty budget stops the retries

- **GIVEN** the `ScrapeFetcher` made 20 retries
- **AND** the fake throws `ECONNRESET`
- **WHEN** `fetch()` runs
- **THEN** the fake is called 1 time
- **AND** `fetch()` rejects with a `ScrapeError` with `kind: 'network'`

### Requirement: Pace after an overload

After an `overload`, `ScrapeFetcher` SHALL wait an extra delay before each later request: 2 seconds after the first `overload`, then double after each next one, at most 30 seconds.

#### Scenario: Overload slows the next requests

- **GIVEN** the fake returns `res(429, { 'retry-after': '1' })` one time, then `res(200)` each time
- **WHEN** the test calls `fetch()` two times, one after the other
- **THEN** the call of the second `fetch()` starts 2000 ms after the end of the first `fetch()`

#### Scenario: Pace doubles and stops at 30 seconds

- **GIVEN** the `ScrapeFetcher` got 5 `overload` errors
- **WHEN** the test reads its extra delay
- **THEN** the extra delay is 30000 ms

### Requirement: Snapshot of a bad response

`SnapshotService.save(run, response, kind)` SHALL save a `block` or `layout` response with a gzipped body and with no `set-cookie` and no `cookie` header. It SHALL save at most one snapshot for each cycle, site and kind, and SHALL return the ID of the snapshot. It SHALL save nothing for another kind.

#### Scenario: Block response is saved

- **GIVEN** a response with status 403, the header `set-cookie: s=1` and the body `<html>blocked</html>`
- **WHEN** `save(R, response, 'block')` runs
- **THEN** `scrape_snapshot` has a row with `site: 'dou'`, `status: 403`, `error_kind: 'block'` and the cycle C
- **AND** the headers of the row have no `set-cookie`
- **AND** `gunzip` of the body gives `<html>blocked</html>`

#### Scenario: Second snapshot of a cycle is not saved

- **GIVEN** `save(R, response, 'block')` returned the ID 5
- **WHEN** `save()` runs again for a run of `dou` in the cycle C with the kind `block`
- **THEN** the result is 5
- **AND** `scrape_snapshot` has 1 row

#### Scenario: Network error is not saved

- **WHEN** `save(R, response, 'network')` runs
- **THEN** the result is `null`
- **AND** `scrape_snapshot` has no row
