# Delta for vacancy-ingest

Shared data of the examples:

- The database test data of change `261217-1337` (`draftA`, the site queries 1, 2 and 3, `now`).
- `douA` is `draftA`: `dou`, `externalId` `a`, company `Acme`, title `Senior Node.js Developer`. `djinniA` is a `djinni` draft with `externalId` `100`, the company `ТОВ «Acme»` and the title `Senior  Node.js developer`.

## MODIFIED Requirements

### Requirement: New posting

`IngestService.save()` SHALL write a draft with an unknown (`site`, `externalId`) as a new posting. It SHALL link the posting to the candidate vacancy of its dedup key, or to a new vacancy with this key when there is no candidate, and SHALL return the state `new` for it. The posting, the vacancy and the match row SHALL be written in one transaction.

#### Scenario: New draft makes a posting and a vacancy

- **WHEN** `save('dou', 1, [draftA])` runs at `now`
- **THEN** the result is `['new']`
- **AND** `vacancy_posting` has 1 row with `external_id` `a`, `status` `active`, and `first_seen_at`, `last_seen_at`, `content_changed_at` equal to `now`
- **AND** `vacancy` has 1 row with `dedup_key` `named:acme|senior node.js developer`, and the posting links to it
- **AND** `posting_match` has the row (1, the posting)

## ADDED Requirements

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
