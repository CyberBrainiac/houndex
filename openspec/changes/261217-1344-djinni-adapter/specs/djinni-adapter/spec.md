# Delta for djinni-adapter

Shared data of the examples:

- The fixtures of `design.md` DJ9. `job1` of `search-page-1.html` has `identifier` 862777, the title `Senior  Back-end Developer`, the URL `https://djinni.co/jobs/862777-senior-back-end-developer/`, the company `Acme`, the category `Node.js`, `jobLocationType` `TELECOMMUTE`, `monthsOfExperience` 60, `datePosted` `2026-12-16T16:22:17.562600` and `baseSalary` `{ currency: 'USD', value: { minValue: 6500, maxValue: 7500, unitText: 'MONTH' } }`.
- `query` is the `djinni` site query with the keyword `node.js` and no filters.

## ADDED Requirements

### Requirement: Search request of Djinni

`DjinniAdapter.listRequest(siteQuery, cursor)` SHALL request `https://djinni.co/jobs/?all_keywords=<keyword>&search_type=basic-search` with the keyword URL-encoded, and add `page=<cursor>` when the cursor is set. A site query with a filter SHALL throw a `ScrapeError` with `kind: 'internal'`.

#### Scenario: First page of a keyword

- **WHEN** `listRequest(query, null)` runs
- **THEN** the URL is `https://djinni.co/jobs/?all_keywords=node.js&search_type=basic-search`

#### Scenario: Next page of a keyword

- **WHEN** `listRequest(query, 2)` runs
- **THEN** the URL is `https://djinni.co/jobs/?all_keywords=node.js&search_type=basic-search&page=2`

#### Scenario: Djinni filter is refused

- **WHEN** `listRequest()` runs with the filter `{ name: 'exp_level', value: '2y' }`
- **THEN** it throws a `ScrapeError` with `kind: 'internal'` and a message with `exp_level`

### Requirement: Result page of Djinni

`parseList()` SHALL give each `JobPosting` of the JSON-LD array as a card, and `nextCursor` = the page of `<link rel="next">` or `null`. A page with no JSON-LD array and the text `No jobs found` SHALL give `empty: true`. A page with no JSON-LD array and no such text SHALL give `listFound: false`.

#### Scenario: Page with a next page

- **WHEN** `parseList()` runs with `search-page-1.html`
- **THEN** the result has 3 cards, `listFound: true`, `empty: false` and `nextCursor: 2`

#### Scenario: Last page of Djinni

- **WHEN** `parseList()` runs with `search-last.html`
- **THEN** the result has `nextCursor: null`

#### Scenario: Search with no results

- **WHEN** `parseList()` runs with `no-results.html`
- **THEN** the result has 0 cards and `empty: true`

#### Scenario: Page with no JSON is not a list

- **WHEN** `parseList()` runs with `no-json.html`
- **THEN** the result has `listFound: false` and `empty: false`

### Requirement: Card of Djinni

`toPosting(card)` SHALL convert a valid card to a `PostingDraft` with the rules of `design.md` §2.

#### Scenario: Full Djinni card

- **WHEN** `toPosting(job1)` runs
- **THEN** the draft has `externalId` `862777`, the title `Senior Back-end Developer` and `companyName` `Acme`
- **AND** the salary `{ min: 6500, max: 7500, currency: 'USD', period: 'month' }`
- **AND** the categories `['node.js']`, `remote: true` and `experienceYears: 5`
- **AND** `publishedAt` 2026-12-16T14:22:17.562Z

#### Scenario: Card with no salary

- **WHEN** `toPosting()` runs with `job1` with no `baseSalary` and no `jobLocationType`
- **THEN** the draft has `salary: null` and `remote: null`

### Requirement: Djinni pace

The host of the adapter SHALL have `maxConcurrent: 1` and `minIntervalMs: 3000`, and SHALL be in `ALLOWED_HOSTS`.

#### Scenario: Two Djinni requests keep the interval

- **GIVEN** the `HostLimiter` of `djinni.co` and a fake clock
- **WHEN** two requests to `djinni.co` start at the same time
- **THEN** the second request starts 3000 ms after the first
