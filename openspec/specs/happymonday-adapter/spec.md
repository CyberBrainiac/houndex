# happymonday-adapter

## Purpose

The Happy Monday adapter reads the IT vacancies of Happy Monday from the official feed for aggregators, in feed mode. Each run reads only the vacancies that changed since the last run. The adapter converts each job of the feed to a posting draft that keeps the link to its page on Happy Monday.

Shared data of the examples:

- The fixtures in `apps/back/src/scrape/sites/happymonday/fixtures/` (change `261217-1338`, HM8). `job1` of `page-1.json` has the id `2146737`, the title `Full-stack  JavaScript Developer `, the company `Acme`, the categories `{ name: 'Fullstack розробник', slug: 'fullstack-developer' }` and `{ name: 'IT-розробка', slug: 'it' }`, `job_format` `['remote']`, the salary `{ type: 'monthly', currency: 'uah', min: '80000', max: '100000' }` and the description `<p>Hello&nbsp;team</p><ul><li>Node.js</li><li>SQL</li></ul>`.
- `now` is 2026-12-17T10:00:00Z.

## Requirements

### Requirement: Feed request of Happy Monday

`HappyMondayAdapter.feedRequest(cursor, since)` SHALL request `https://happymonday.ua/jobs-feed.json` with `category=it`, `per_page=100`, `page` = the cursor or 1, and `since` in UTC with no milliseconds. With no `since`, it SHALL send now minus 14 days.

#### Scenario: First run reads 14 days

- **WHEN** `feedRequest(null, null)` runs at `now`
- **THEN** the URL is `https://happymonday.ua/jobs-feed.json?category=it&per_page=100&page=1&since=2026-12-03T10:00:00Z`

#### Scenario: Next page keeps the since time

- **WHEN** `feedRequest(2, new Date('2026-12-17T07:50:00.123Z'))` runs
- **THEN** the URL is `https://happymonday.ua/jobs-feed.json?category=it&per_page=100&page=2&since=2026-12-17T07:50:00Z`

### Requirement: Feed page of Happy Monday

`parseList()` SHALL give the jobs of `data` as cards, `nextCursor` = the next page number when more jobs are left and `null` on the last page, and `empty: true` when `meta.total` is 0. A body that is not the feed JSON SHALL give `listFound: false`.

#### Scenario: First page has a next page

- **WHEN** `parseList()` runs with `page-1.json`
- **THEN** the result has 3 cards, `listFound: true`, `empty: false` and `nextCursor: 2`

#### Scenario: Last page has no next page

- **WHEN** `parseList()` runs with `page-2.json`
- **THEN** the result has `nextCursor: null`

#### Scenario: Empty feed

- **WHEN** `parseList()` runs with `empty.json`
- **THEN** the result has 0 cards and `empty: true`

#### Scenario: Body that is not JSON is not a list

- **WHEN** `parseList()` runs with `not-json.html`
- **THEN** the result has `listFound: false` and 0 cards

### Requirement: Card of Happy Monday

`toPosting(card)` SHALL convert a valid card to a `PostingDraft` with the rules of `design.md` §2 of change `261217-1338`.

#### Scenario: Full card

- **WHEN** `toPosting(job1)` runs
- **THEN** the draft has `externalId` `2146737`, the title `Full-stack JavaScript Developer` and `companyName` `Acme`
- **AND** the salary `{ min: 80000, max: 100000, currency: 'UAH', period: 'month' }`
- **AND** the categories `['fullstack розробник']` and `remote: true`
- **AND** the description `Hello team\n- Node.js\n- SQL`
- **AND** the draft passes `postingDraftSchema` with the host `happymonday.ua`

#### Scenario: Card with no salary and no company

- **WHEN** `toPosting()` runs with `job1` with no `salary`, no `company` and an empty `job_format`
- **THEN** the draft has `salary: null`, `companyName: null` and `remote: null`

#### Scenario: Salary of an unknown type is not kept

- **WHEN** `toPosting()` runs with `job1` with the salary type `per_project`
- **THEN** the draft has `salary: null`
- **AND** `raw.salary.type` is `per_project`

### Requirement: Happy Monday pace

The host of the adapter SHALL have `maxConcurrent: 1` and `minIntervalMs: 2500`, and SHALL be in `ALLOWED_HOSTS`.

#### Scenario: Two requests keep the interval

- **GIVEN** the `HostLimiter` of `happymonday.ua` and a fake clock
- **WHEN** two requests to `happymonday.ua` start at the same time
- **THEN** the second request starts 2500 ms after the first
