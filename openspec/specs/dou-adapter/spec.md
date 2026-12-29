# dou-adapter

## Purpose

The DOU adapter finds the DOU vacancies of each keyword through the public RSS search of DOU, in search mode. The RSS title gives the company, the salary and the cities, and the RSS text gives the full description. The adapter converts each RSS item to a posting draft that keeps the link to its page on DOU. When DOU asks to stop, one setting turns the site off and one command deletes its data.

Shared data of the examples:

- The fixtures in `apps/back/src/scrape/sites/dou/fixtures/` (change `261217-1343`, DO12). `item1` of `search-node-js.xml` has the title `Senior Backend Engineer в Acme, $3000–4500, Київ, Львів`, the link `https://jobs.dou.ua/companies/acme/vacancies/377053/?utm_source=jobsrss`, the description `<p>Text</p>` and the `pubDate` `Mon, 07 Dec 2026 16:21:58 +0200`.
- `query` is the `dou` site query with the keyword `node.js` and no filters.

## Requirements

### Requirement: Search request of DOU

`DouAdapter.listRequest(siteQuery, cursor, params)` SHALL request `https://jobs.dou.ua/vacancies/feeds/?search=<keyword>` with the keyword URL-encoded. It SHALL append each site parameter in the given order, URL-encoded.

#### Scenario: Keyword goes to the search parameter

- **WHEN** `listRequest(query, null, [])` runs
- **THEN** the URL is `https://jobs.dou.ua/vacancies/feeds/?search=node.js`

#### Scenario: Keyword with special characters is encoded

- **WHEN** `listRequest()` runs with the keyword `c# & .net`
- **THEN** the URL is `https://jobs.dou.ua/vacancies/feeds/?search=c%23+%26+.net`

#### Scenario: DOU filters go to the URL

- **WHEN** `listRequest(query, null, params)` runs with the parameters `exp` `1-3` and `remote` with an empty value
- **THEN** the URL is `https://jobs.dou.ua/vacancies/feeds/?search=node.js&exp=1-3&remote=`

#### Scenario: Value cannot add a parameter

- **WHEN** `listRequest(query, null, params)` runs with the parameter `city` `Київ&search=x`
- **THEN** the URL has one parameter `search` with the value `node.js`

### Requirement: RSS page of DOU

`parseList()` SHALL give each `item` of the RSS as a card and `nextCursor: null`. A channel with no item SHALL give `empty: true`. A body with no `rss > channel` SHALL give `listFound: false`.

#### Scenario: RSS with items

- **WHEN** `parseList()` runs with `search-node-js.xml`
- **THEN** the result has 3 cards, `listFound: true`, `empty: false` and `nextCursor: null`

#### Scenario: RSS with no items

- **WHEN** `parseList()` runs with `empty.xml`
- **THEN** the result has 0 cards and `empty: true`

#### Scenario: HTML page is not a list

- **WHEN** `parseList()` runs with `challenge.html`
- **THEN** the result has `listFound: false`

### Requirement: Card of DOU

`toPosting(card)` SHALL convert a valid card to a `PostingDraft` with the rules of change `261217-1343` `design.md` §2 and §3.

#### Scenario: Full title is split

- **WHEN** `toPosting(item1)` runs
- **THEN** the draft has `externalId` `377053` and the URL `https://jobs.dou.ua/companies/acme/vacancies/377053/`
- **AND** the title `Senior Backend Engineer`, `companyName` `Acme` and the cities `['Київ', 'Львів']`
- **AND** the salary `{ min: 3000, max: 4500, currency: 'USD', period: 'month' }`
- **AND** `publishedAt` 2026-12-07T14:21:58Z and the description `Text`

#### Scenario: Remote vacancy with a minimum salary

- **WHEN** `toPosting()` runs with `item1` with the title `Менеджер в команду продажу в Acme, від $1200, віддалено`
- **THEN** the draft has the title `Менеджер в команду продажу`, `companyName` `Acme`, `remote: true` and the cities `[]`
- **AND** the salary `{ min: 1200, max: null, currency: 'USD', period: 'month' }`

#### Scenario: Title with HTML entities

- **WHEN** `toPosting()` runs with `item1` with the title text `AI &amp; Data Engineer в Acme, до&nbsp;$5500, віддалено`
- **THEN** the draft has the title `AI & Data Engineer`, `companyName` `Acme` and `remote: true`
- **AND** the salary `{ min: null, max: 5500, currency: 'USD', period: 'month' }`

#### Scenario: Company name with в

- **WHEN** `toPosting()` runs with `item1` with the title `Розробник в Державний центр управління в надзвичайних ситуаціях, $630–650, Київ`
- **THEN** the draft has the title `Розробник`, `companyName` `Державний центр управління в надзвичайних ситуаціях` and the cities `['Київ']`

#### Scenario: Hot link has the same ID

- **WHEN** `toPosting()` runs with `item1` with the link `https://jobs.dou.ua/companies/acme/vacancies/377053/?from=list_hot`
- **THEN** the draft has `externalId` `377053` and the URL `https://jobs.dou.ua/companies/acme/vacancies/377053/`

### Requirement: DOU pace

The host of the adapter SHALL have `maxConcurrent: 1` and `minIntervalMs: 3000`, and SHALL be in `ALLOWED_HOSTS`.

#### Scenario: Two DOU requests keep the interval

- **GIVEN** the `HostLimiter` of `jobs.dou.ua` and a fake clock
- **WHEN** two requests to `jobs.dou.ua` start at the same time
- **THEN** the second request starts 3000 ms after the first

### Requirement: Deletion of the data of a site

`deleteSiteData(prisma, site)` SHALL delete, in one transaction, the `posting_match` rows and the postings of the given site, the vacancies that have no posting left with their user statuses, and the snapshots of the site. It SHALL NOT change the data of other sites.

#### Scenario: DOU data is deleted

- **GIVEN** a `dou` posting and a `happymonday` posting with their own vacancies and matches, a vacancy with one `dou` posting and one `happymonday` posting, and one snapshot of each site
- **WHEN** `deleteSiteData(prisma, 'dou')` runs
- **THEN** no `dou` posting and no match of a `dou` posting is left
- **AND** the vacancy of the `dou` posting alone is deleted
- **AND** the `dou` snapshot is deleted
- **AND** the other vacancies, the `happymonday` postings, matches and snapshot, and the site queries are left

#### Scenario: Status does not block the deletion

- **GIVEN** User A has the status `applied` for the vacancy of the `dou` posting alone, and for the vacancy with the 2 postings
- **WHEN** `deleteSiteData(prisma, 'dou')` runs
- **THEN** `user_vacancy` has only the status of the vacancy with the `happymonday` posting

#### Scenario: Unknown site is refused

- **WHEN** the delete command runs with the argument `work`
- **THEN** it ends with the exit code 1 and deletes nothing

### Requirement: Places of a DOU title

`toPosting(card)` SHALL give only the places of the title as cities, with the rule TC2 of change `261229-1511` `design.md` §1. The other parts directly after the company SHALL be a part of the company name. `Україна` and `Ukraine` SHALL NOT be a city or a part of the company name.

#### Scenario: Legal form is a part of the company

- **WHEN** `toPosting()` runs with `item1` with the title `Senior Front-End Engineer в Svitla Systems, Inc., Київ, Львів, віддалено`
- **THEN** the draft has `companyName` `Svitla Systems, Inc.`, the cities `['Київ', 'Львів']` and `remote: true`

#### Scenario: Part with a number is a part of the company

- **WHEN** `toPosting()` runs with `item1` with the title `Backend Developer в Азов, 1 корпус НГУ, $600–2800`
- **THEN** the draft has `companyName` `Азов, 1 корпус НГУ` and the cities `[]`
- **AND** the salary `{ min: 600, max: 2800, currency: 'USD', period: 'month' }`

#### Scenario: Country is not a city

- **WHEN** `toPosting()` runs with `item1` with the title `Product Engineer в Ekreative, Ukraine, Черкаси`, and then with the title `Керівник відділу в IT SmartFlex, Україна, віддалено, Київ`
- **THEN** the drafts have `companyName` `Ekreative` and `IT SmartFlex`
- **AND** the cities `['Черкаси']` and `['Київ']`

#### Scenario: City of another country stays a city

- **WHEN** `toPosting()` runs with `item1` with the title `Sales Manager в Acme, Варшава (Польща), за кордоном`
- **THEN** the draft has `companyName` `Acme` and the cities `['Варшава (Польща)', 'за кордоном']`
