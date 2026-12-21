# vacancy-ingest

## Purpose

The vacancy ingest saves the posting drafts of the scrape engine. Each vacancy of a site is one posting: a site that shows the vacancy again updates the same row, and a new text overwrites the old text. Each posting links to a canonical vacancy. A new posting links to the canonical vacancy of the same dedup key on another site (change `261217-1354`). The ingest records which site query found each posting, and for a feed site it finds the postings of each keyword locally.

Shared data of the examples:

- A database test uses the test database after `db:deploy`. It empties `posting_match`, `vacancy_posting`, `vacancy` and `site_query` before each test, and adds the `dou` site queries 1 (`node.js`) and 2 (`backend`) and the `happymonday` site query 3 (`node.js`).
- `draftA` is a valid `PostingDraft` of `dou` with `externalId` `a`, the title `Senior Node.js Developer`, the company `Acme`, the description `Text 1`, `publishedAt` 2026-12-15T09:00:00Z and `updatedAt` `null`.
- `now` is 2026-12-17T10:00:00Z.
- `douA` is `draftA`: `dou`, `externalId` `a`, company `Acme`, title `Senior Node.js Developer`. `djinniA` is a `djinni` draft with `externalId` `100`, the company `ТОВ «Acme»` and the title `Senior  Node.js developer`.

## Requirements

### Requirement: New posting

`IngestService.save()` SHALL write a draft with an unknown (`site`, `externalId`) as a new posting. It SHALL link the posting to the candidate vacancy of its dedup key, or to a new vacancy with this key when there is no candidate, and SHALL return the state `new` for it. The posting, the vacancy and the match row SHALL be written in one transaction.

#### Scenario: New draft makes a posting and a vacancy

- **WHEN** `save('dou', 1, [draftA])` runs at `now`
- **THEN** the result is `['new']`
- **AND** `vacancy_posting` has 1 row with `external_id` `a`, `status` `active`, and `first_seen_at`, `last_seen_at`, `content_changed_at` equal to `now`
- **AND** `vacancy` has 1 row with `dedup_key` `named:acme|senior node.js developer`, and the posting links to it
- **AND** `posting_match` has the row (1, the posting)

### Requirement: Known posting

For a draft with a known (`site`, `externalId`), `save()` SHALL set `last_seen_at` of the posting and of its vacancy to now, and copy `published_at` and `site_updated_at` from the draft. When the content hash is different or the posting is `closed`, it SHALL overwrite the scraped fields and `raw`, set `content_changed_at` to now and `status` to `active`, and return `changed`. Else it SHALL return `unchanged`.

#### Scenario: Same draft is unchanged

- **GIVEN** `save('dou', 1, [draftA])` ran at 2026-12-16T10:00:00Z
- **WHEN** `save('dou', 1, [draftA])` runs at `now`
- **THEN** the result is `['unchanged']`
- **AND** the posting has `last_seen_at` `now` and `content_changed_at` 2026-12-16T10:00:00Z
- **AND** its vacancy has `last_seen_at` `now`

#### Scenario: New date alone is unchanged

- **GIVEN** `save('dou', 1, [draftA])` ran
- **WHEN** `save()` runs with `draftA` with `updatedAt` 2026-12-17T08:00:00Z
- **THEN** the result is `['unchanged']`
- **AND** the posting has `site_updated_at` 2026-12-17T08:00:00Z

#### Scenario: New text overwrites the posting

- **GIVEN** `save('dou', 1, [draftA])` ran at 2026-12-16T10:00:00Z
- **WHEN** `save()` runs at `now` with `draftA` with the description `Text 2`
- **THEN** the result is `['changed']`
- **AND** the posting has the description `Text 2` and `content_changed_at` `now`
- **AND** `vacancy_posting` has 1 row and `vacancy` has 1 row

#### Scenario: Closed posting seen again is active

- **GIVEN** the posting of `draftA` has `status` `closed`
- **WHEN** `save('dou', 1, [draftA])` runs
- **THEN** the result is `['changed']`
- **AND** the posting has `status` `active`

### Requirement: Posting matches

`save()` SHALL write one `posting_match` row for each pair of a site query and a posting that it gets, and SHALL write no row when the site query is `null`.

#### Scenario: Two site queries find one posting

- **WHEN** `save('dou', 1, [draftA])` and then `save('dou', 2, [draftA])` run
- **THEN** `vacancy_posting` has 1 row
- **AND** `posting_match` has the rows (1, the posting) and (2, the posting)

#### Scenario: Feed draft has no match

- **WHEN** `save('happymonday', null, [a valid happymonday draft])` runs
- **THEN** `vacancy_posting` has 1 row
- **AND** `posting_match` has no row

### Requirement: Postings that need a vacancy page

`IngestService.needDetail(site, externalIds)` SHALL return the IDs of the list that have no posting of the site.

#### Scenario: Only unknown IDs need a page

- **GIVEN** `save('dou', 1, [draftA])` ran
- **WHEN** `needDetail('dou', ['a', 'b'])` runs
- **THEN** the result is the set `{ 'b' }`

### Requirement: Keyword match of a feed site

`IngestService.matchFeed(site, siteQuery, newSince)` SHALL match the active postings of the site that are fresh and that have the keyword as a whole word in the title or in a category. It SHALL write a `posting_match` row for each match, and return `found` = the number of matches and `newCount` = the matches with `first_seen_at` at or after `newSince`. A whole word has no letter, digit or `_` just before it and just after it.

#### Scenario: Keyword in the title matches

- **GIVEN** a fresh active `happymonday` posting with the title `Node.js Developer (NestJS)` and no categories, first seen at 2026-12-17T09:00:00Z
- **WHEN** `matchFeed('happymonday', site query 3, 2026-12-17T08:00:00Z)` runs
- **THEN** the result is `{ found: 1, newCount: 1 }`
- **AND** `posting_match` has the row (3, the posting)

#### Scenario: Keyword in a category matches

- **GIVEN** a fresh active `happymonday` posting with the title `Backend Engineer` and the category `node.js розробник`, first seen at 2026-12-10T09:00:00Z
- **WHEN** `matchFeed('happymonday', site query 3, 2026-12-17T08:00:00Z)` runs
- **THEN** the result is `{ found: 1, newCount: 0 }`

#### Scenario: Part of a word does not match

- **GIVEN** a fresh active `happymonday` posting with the title `JavaScript Developer`
- **WHEN** `matchFeed()` runs with a `happymonday` site query with the keyword `java`
- **THEN** the result is `{ found: 0, newCount: 0 }`

#### Scenario: Old or closed posting does not match

- **GIVEN** a `happymonday` posting with the title `Node.js Developer` and `published_at` 2026-11-20T09:00:00Z, and a fresh `closed` posting with the same title
- **WHEN** `matchFeed('happymonday', site query 3, 2026-12-17T08:00:00Z)` runs at `now`
- **THEN** the result is `{ found: 0, newCount: 0 }`

#### Scenario: Special characters of a keyword are plain text

- **GIVEN** fresh active `happymonday` postings with the titles `C++ Developer` and `C Developer`, first seen at 2026-12-10T09:00:00Z
- **WHEN** `matchFeed()` runs with a `happymonday` site query with the keyword `c++` and `newSince` 2026-12-17T08:00:00Z
- **THEN** the result is `{ found: 1, newCount: 0 }`
- **AND** `posting_match` has only the row of the posting `C++ Developer`

### Requirement: Content hash

`contentHash(draft)` SHALL give the SHA-256 (hex) of the title, the company, the salary, the cities and the description of the draft. Other fields SHALL NOT change it.

#### Scenario: Date does not change the hash

- **WHEN** `contentHash()` runs with `draftA`, and with `draftA` with `updatedAt` 2026-12-17T08:00:00Z and another `raw`
- **THEN** the two results are equal

#### Scenario: Salary changes the hash

- **WHEN** `contentHash()` runs with `draftA`, and with `draftA` with the salary `{ min: 3000, max: 4000, currency: 'USD', period: 'month' }`
- **THEN** the two results are different

### Requirement: Dedup key

`dedupKey(draft)` SHALL give `named:<company>|<title>` for a draft with a company, and `anon:<title>|<Kyiv date>` for a draft with no company, with the steps of change `261217-1354` `design.md` §2. A company that is empty after the steps SHALL count as no company. The key SHALL have at most 520 characters.

#### Scenario: Legal form and quotes do not change the key

- **WHEN** `dedupKey()` runs with the company `ТОВ «Acme»` and with the company `Acme, LLC`, both with the title `Senior Node.js Developer`
- **THEN** both keys are `named:acme|senior node.js developer`

#### Scenario: Ukrainian quotes do not change the key

- **WHEN** `dedupKey()` runs with the company `ТОВ „Acme“` and the title `Senior Node.js Developer`
- **THEN** the key is `named:acme|senior node.js developer`

#### Scenario: Anonymous key has the Kyiv date

- **WHEN** `dedupKey()` runs with no company, the title `QA Engineer` and `publishedAt` 2026-12-16T23:30:00Z
- **THEN** the key is `anon:qa engineer|2026-12-17`

#### Scenario: Company of only a legal form is anonymous

- **WHEN** `dedupKey()` runs with the company `LLC`, the title `QA Engineer` and `publishedAt` 2026-12-16T10:00:00Z
- **THEN** the key is `anon:qa engineer|2026-12-16`

#### Scenario: Long key is cut to the column size

- **WHEN** `dedupKey()` runs with the company `Acme` and a title of 300 letters `İ`
- **THEN** the key has 520 characters

### Requirement: Same vacancy on two sites

A new posting SHALL link to a vacancy with the same dedup key and `last_seen_at` in the last 14 days, and SHALL set its `last_seen_at` to now. An older vacancy SHALL NOT be a candidate.

#### Scenario: Djinni posting joins the DOU vacancy

- **GIVEN** `save('dou', 1, [douA])` ran at 2026-12-16T10:00:00Z
- **WHEN** `save('djinni', null, [djinniA])` runs at `now`
- **THEN** `vacancy_posting` has 2 rows that link to the same vacancy
- **AND** `vacancy` has 1 row with `last_seen_at` `now`

#### Scenario: Old vacancy is not a candidate

- **GIVEN** `save('dou', 1, [douA])` ran at 2026-11-20T10:00:00Z, and the vacancy was not seen after it
- **WHEN** `save('djinni', null, [djinniA])` runs at `now`
- **THEN** `vacancy` has 2 rows with the same `dedup_key`

### Requirement: Anonymous vacancies of one site

For an `anon:` key, a vacancy that has a posting of the same site SHALL NOT be a candidate.

#### Scenario: Two anonymous vacancies on one site stay apart

- **GIVEN** a `dou` draft `x` and a `dou` draft `y`, both with no company, the title `QA Engineer` and `publishedAt` 2026-12-16T10:00:00Z
- **WHEN** `save('dou', 1, [x, y])` runs
- **THEN** `vacancy` has 2 rows

#### Scenario: Anonymous vacancy on two sites is one

- **GIVEN** the `dou` draft `x` of the previous scenario was saved
- **WHEN** `save()` runs with a `djinni` draft with no company, the title `QA Engineer` and `publishedAt` 2026-12-16T12:00:00Z
- **THEN** `vacancy` has 1 row with 2 postings

### Requirement: Parallel site jobs make one vacancy

Two transactions that save new postings with the same dedup key at the same time SHALL make one vacancy.

#### Scenario: Two sites save the same vacancy at once

- **WHEN** `save('dou', 1, [douA])` and `save('djinni', null, [djinniA])` start at the same time on two database connections
- **THEN** `vacancy` has 1 row, and both postings link to it
