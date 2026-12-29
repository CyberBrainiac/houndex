# Delta for djinni-adapter

Shared data of the examples:

- `no-results.html` is the empty page of the Ukrainian version. `no-results-en.html` is the empty page of the English version.

## MODIFIED Requirements

### Requirement: Search request of Djinni

`DjinniAdapter.listRequest(siteQuery, cursor, params)` SHALL request `https://djinni.co/jobs/?all_keywords=<keyword>&search_type=basic-search` with the keyword URL-encoded. It SHALL append each site parameter in the given order, URL-encoded, and then `page=<cursor>` when the cursor is set. Each request SHALL have the header `accept-language: uk`.

#### Scenario: First page of a keyword

- **WHEN** `listRequest(query, null, [])` runs
- **THEN** the URL is `https://djinni.co/jobs/?all_keywords=node.js&search_type=basic-search`

#### Scenario: Next page of a keyword

- **WHEN** `listRequest(query, 2, [])` runs
- **THEN** the URL is `https://djinni.co/jobs/?all_keywords=node.js&search_type=basic-search&page=2`

#### Scenario: Djinni filters go to the URL

- **WHEN** `listRequest(query, 2, params)` runs with the parameters `exp_level` `2y` and `exp_level` `3y`
- **THEN** the URL is `https://djinni.co/jobs/?all_keywords=node.js&search_type=basic-search&exp_level=2y&exp_level=3y&page=2`

#### Scenario: Each page asks for the Ukrainian version

- **WHEN** `listRequest(query, null, [])` and `listRequest(query, 2, [])` run
- **THEN** each request has the header `accept-language` with the value `uk`

### Requirement: Result page of Djinni

`parseList()` SHALL give each `JobPosting` of the JSON-LD array as a card. `nextCursor` SHALL be the page after the current page when a link of the pagination goes to it, else `null`. The current page is the `page` parameter of the response URL, or 1. A page with no JSON-LD array SHALL give `empty: true` when it has the text `Немає вакансій за обраними фільтрами` or `No jobs found`. A page with no JSON-LD array and no such text SHALL give `listFound: false`.

#### Scenario: Page with a next page

- **WHEN** `parseList()` runs with `search-page-1.html` and the URL of the first page
- **THEN** the result has 3 cards, `listFound: true`, `empty: false` and `nextCursor: 2`

#### Scenario: Last page of Djinni

- **WHEN** `parseList()` runs with `search-last.html` and the URL of page 3
- **THEN** the result has `nextCursor: null`

#### Scenario: Search with no results

- **WHEN** `parseList()` runs with `no-results.html`
- **THEN** the result has 0 cards and `empty: true`

#### Scenario: English page with no results

- **WHEN** `parseList()` runs with `no-results-en.html`
- **THEN** the result has 0 cards and `empty: true`

#### Scenario: Page with no JSON is not a list

- **WHEN** `parseList()` runs with `no-json.html`
- **THEN** the result has `listFound: false` and `empty: false`

### Requirement: Card of Djinni

`toPosting(card)` SHALL convert a valid card to a `PostingDraft` with the rules of change `261217-1344` `design.md` §2. It SHALL keep the city names in the language of the page.

#### Scenario: Full Djinni card

- **WHEN** `toPosting(job1)` runs
- **THEN** the draft has `externalId` `862777`, the title `Senior Back-end Developer` and `companyName` `Acme`
- **AND** the salary `{ min: 6500, max: 7500, currency: 'USD', period: 'month' }`
- **AND** the categories `['node.js']`, `remote: true` and `experienceYears: 5`
- **AND** `publishedAt` 2026-12-16T14:22:17.562Z

#### Scenario: Card with no salary

- **WHEN** `toPosting()` runs with `job1` with no `baseSalary` and no `jobLocationType`
- **THEN** the draft has `salary: null` and `remote: null`

#### Scenario: Anonymous card with cities

- **WHEN** `toPosting(job2)` runs
- **THEN** the draft has `companyName: null`, the cities `['Kyiv', 'Lviv']`, `salary: null` and `remote: null`

#### Scenario: Card with Ukrainian city names

- **WHEN** `toPosting()` runs with `job2` with `addressLocality` `['Київ', 'Одеса']`
- **THEN** the draft has the cities `['Київ', 'Одеса']`
