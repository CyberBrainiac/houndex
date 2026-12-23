# scrape-engine

## Purpose

The scrape engine runs one site query of any site with the same code: it requests the result pages one after another, checks each card, requests the vacancy pages that are needed, and stops at a stop rule. A site adapter builds the requests and reads the pages of one site. A feed site is read one time in a run, and each site query finds its matches locally.

Shared data of the examples:

- `TestAdapter` (test helper) is a `search` adapter of `dou` with the host `jobs.example`. Its list pages are JSON fixtures: `{ items: [...], next: <cursor or null>, empty: <boolean> }`. A card is `{ id, title, date, promoted? }`.
- A unit test gives the engine a fake `safeFetch()` with the fixture pages, a fake `VACANCY_SINK` and a fake `SnapshotService`.
- `today` is 2026-12-17. A fresh card has the date 2026-12-15. An old card has the date 2026-11-20.
- `query` is the pinned `dou` site query 1 with the keyword `node.js`.

## Requirements

### Requirement: Adapter registry check

At the start of the worker, `AdapterRegistry` SHALL check that each site of `SCRAPER_SITES` has one adapter, and that the host of each adapter is in `ALLOWED_HOSTS`. A failed check SHALL stop the start with an error that names the site.

#### Scenario: Missing adapter stops the start

- **GIVEN** `SCRAPER_SITES` is `dou,djinni` and `SITE_ADAPTERS` has only `TestAdapter` (`dou`)
- **WHEN** the worker starts
- **THEN** the start rejects with an error that has `djinni`

#### Scenario: Host outside the allowlist stops the start

- **GIVEN** `SCRAPER_SITES` is `dou`, and the host `jobs.example` is not in `ALLOWED_HOSTS`
- **WHEN** the worker starts
- **THEN** the start rejects with an error that has `dou`

### Requirement: Bot identity

Each request of the engine SHALL have the header `User-Agent: HoundexBot/<APP_VERSION> (+https://github.com/CyberBrainiac/houndex/blob/main/docs/houndex-bot.md)`.

#### Scenario: Request has the bot name

- **GIVEN** `APP_VERSION` is `1.2.0`
- **WHEN** the engine runs `query`
- **THEN** each call of the fake `safeFetch()` has `User-Agent: HoundexBot/1.2.0 (+https://github.com/CyberBrainiac/houndex/blob/main/docs/houndex-bot.md)`

### Requirement: Page loop

In search mode, the engine SHALL request the result pages of a site query one after another, from the first page to the last next cursor. After each page, it SHALL give the drafts to the sink and call `progress()` with the totals of `design.md` EN13.

#### Scenario: Engine follows the next cursor

- **GIVEN** page 1 has 2 fresh cards and `next: 'p2'`, and page 2 has 1 fresh card and `next: null`
- **AND** the sink saves each draft as `new`
- **WHEN** the engine runs `query`
- **THEN** the fake `safeFetch()` gets the requests of page 1 and page 2, in this order
- **AND** the result is `{ outcome: 'done', totals: { pages: 2, requests: 2, found: 3, newCount: 3 } }`
- **AND** `progress()` is called 2 times

### Requirement: Stop rules

The engine SHALL stop a site query after a page when one rule of `design.md` EN7 is true: no next cursor; each card that is not promoted is older than 14 days; the site query was scraped before and each card of the page is unchanged; or the next request URL was requested before in the site query.

#### Scenario: Old page stops the site query

- **GIVEN** page 1 has 2 old cards and `next: 'p2'`
- **WHEN** the engine runs `query`
- **THEN** the fake `safeFetch()` gets 1 request

#### Scenario: Old promoted card does not stop the site query

- **GIVEN** page 1 has 1 old card with `promoted: true`, 1 fresh card and `next: 'p2'`, and page 2 has `next: null`
- **WHEN** the engine runs `query`
- **THEN** the fake `safeFetch()` gets 2 requests

#### Scenario: Unchanged page stops a known site query

- **GIVEN** `query` has a `last_scraped_at`, and the sink saves each draft of page 1 as `unchanged`
- **AND** page 1 has `next: 'p2'`
- **WHEN** the engine runs `query`
- **THEN** the fake `safeFetch()` gets 1 request

#### Scenario: Unchanged page does not stop a new site query

- **GIVEN** `query` has no `last_scraped_at`, and the sink saves each draft of page 1 as `unchanged`
- **AND** page 1 has `next: 'p2'`, and page 2 has `next: null`
- **WHEN** the engine runs `query`
- **THEN** the fake `safeFetch()` gets 2 requests

#### Scenario: Repeated next page stops the loop

- **GIVEN** page 1 has `next: 'p2'`, and page 2 has `next: 'p1'`
- **WHEN** the engine runs `query`
- **THEN** the fake `safeFetch()` gets 2 requests
- **AND** the log has a warning with `loop` and the site `dou`

### Requirement: Card check

The engine SHALL check each card with the schema of the adapter, and each draft of `toPosting()` with `postingDraftSchema` and the host of the adapter. It SHALL skip a bad card or a bad draft and count it as a bad card. It SHALL throw a `ScrapeError` with `kind: 'layout'` and save a snapshot when more than 20% of the cards of a page are bad, or when a page has no list container and no empty-result marker two times in a row. A page with the empty-result marker SHALL end the site query with no error.

#### Scenario: One bad card is skipped

- **GIVEN** page 1 has 9 valid fresh cards, 1 card with no `id`, and `next: null`
- **WHEN** the engine runs `query`
- **THEN** the sink gets 9 drafts
- **AND** the result has `found: 9`

#### Scenario: Draft with a link to another host is skipped

- **GIVEN** page 1 has 9 valid fresh cards and `next: null`, and the draft of 1 more fresh card has the URL `https://evil.example/1`
- **WHEN** the engine runs `query`
- **THEN** the sink gets 9 drafts
- **AND** no draft that the sink gets has the host `evil.example`

#### Scenario: Many bad cards are a layout change

- **GIVEN** page 1 has 7 valid cards and 3 cards with no `id`
- **WHEN** the engine runs `query`
- **THEN** the engine rejects with a `ScrapeError` with `kind: 'layout'`
- **AND** the fake `SnapshotService` gets the response of page 1 with the kind `layout`

#### Scenario: Page with no list is requested again

- **GIVEN** the response of page 1 has no list container and no empty marker, two times
- **WHEN** the engine runs `query`
- **THEN** the fake `safeFetch()` gets the request of page 1 two times
- **AND** the engine rejects with a `ScrapeError` with `kind: 'layout'`

#### Scenario: Empty result is not an error

- **GIVEN** page 1 has `empty: true` and no cards
- **WHEN** the engine runs `query`
- **THEN** the result is `{ outcome: 'done', totals: { pages: 1, requests: 1, found: 0, newCount: 0 } }`

### Requirement: Vacancy pages

When the adapter has `detail`, the engine SHALL request the vacancy page of each card that `needDetail()` returns, and fill the empty fields of the draft with the fields of the page. A vacancy page that is not found, or that fails with an error that is not a block, SHALL keep the draft with the fields of the list.

#### Scenario: New card gets its vacancy page

- **GIVEN** `TestAdapter` has `detail`, and page 1 has the fresh cards `a` and `b` and `next: null`
- **AND** `needDetail()` returns `{ 'a' }`, and the vacancy page of `a` has the description `Full text`
- **WHEN** the engine runs `query`
- **THEN** the fake `safeFetch()` gets the request of page 1 and the vacancy page of `a`
- **AND** the draft `a` that the sink gets has the description `Full text`

#### Scenario: Missing vacancy page keeps the card

- **GIVEN** `needDetail()` returns `{ 'a' }`, and the vacancy page of `a` answers `404`
- **WHEN** the engine runs `query`
- **THEN** the sink gets the draft `a` with the fields of the list
- **AND** the result has `outcome: 'done'`

### Requirement: Block ends the site

When a request of a run is a block, the engine SHALL save a snapshot, end the site query with `{ outcome: 'blocked', errorKind: 'block' }`, and send no more request in the run.

#### Scenario: Block of page 2 ends the run

- **GIVEN** page 1 has fresh cards and `next: 'p2'`, and page 2 answers `403`
- **WHEN** the engine runs `query`
- **THEN** the result is `{ outcome: 'blocked', errorKind: 'block' }` with `pages: 1`
- **AND** the fake `SnapshotService` gets the response of page 2 with the kind `block`
- **AND** a next `run()` of the same session sends no request and returns `blocked`

### Requirement: Stop between pages

The engine SHALL check the run signal before each request. When the signal is aborted, it SHALL throw the abort reason and send no more requests.

#### Scenario: Abort after page 1 stops the loop

- **GIVEN** page 1 has fresh cards and `next: 'p2'`
- **AND** the run signal aborts while the sink saves the drafts of page 1
- **WHEN** the engine runs `query`
- **THEN** the engine rejects with the abort reason
- **AND** the fake `safeFetch()` gets 1 request

### Requirement: Feed mode

For a `feed` adapter, `prepare()` SHALL read the feed pages with the page loop and the stop rules, and give the drafts to the sink with no site query. It SHALL send `since` = the `started_at` of the last `done` run of the site minus 10 minutes. `run(siteQuery)` SHALL send no request and SHALL return the result of `matchFeed()`, with `newSince` = the time when `prepare()` started.

#### Scenario: Prepare reads the feed since the last run

- **GIVEN** a `feed` test adapter, and the last `done` run of the site started at 2026-12-17T08:00:00Z
- **WHEN** the session calls `prepare()`
- **THEN** the first feed request has `since` 2026-12-17T07:50:00Z
- **AND** the sink gets the drafts with the site query `null`

#### Scenario: Feed site query matches locally

- **GIVEN** `prepare()` of the session started at 2026-12-17T10:00:00Z, and `matchFeed()` returns `{ found: 4, newCount: 1 }`
- **WHEN** the session runs a site query of the feed adapter
- **THEN** the fake `safeFetch()` gets no request
- **AND** `matchFeed()` gets `newSince` 2026-12-17T10:00:00Z
- **AND** the result is `{ outcome: 'done', totals: { pages: 0, requests: 0, found: 4, newCount: 1 } }`

### Requirement: Parameters of a site query

In search mode, the engine SHALL read the site parameters of a site query one time before its first page. It SHALL give them to the adapter for each page.

#### Scenario: Each page gets the parameters

- **GIVEN** `paramsOf()` gives `[{ param: 'exp', value: '1-3' }]`, and the site has 2 pages
- **WHEN** the engine runs a site query with the filter `exp` `1-3`
- **THEN** `paramsOf()` gets 1 call
- **AND** `listRequest()` gets the parameters for page 1 and page 2
