# vacancy-freshness

## Purpose

A vacancy is fresh for 14 days after its last update on the site, or after its publication when the site gives no update date (MVP-04). All parts of the scraper use one rule and one constant for it: `isFreshPosting()` in code and `freshPostingSql()` in SQL. Freshness is computed on read, and an expression index makes the SQL condition one range scan.

Shared data of the examples:

- `now` is 2026-12-17T10:00:00Z.
- A database test uses the test database after `db:deploy`.

## Requirements

### Requirement: Fresh posting

A posting SHALL be fresh when `coalesce(site_updated_at, published_at)` is after `now` minus `FRESH_DAYS` (14) days. `isFreshPosting()` and `freshPostingSql()` SHALL give the same result.

#### Scenario: Recent publication is fresh

- **WHEN** `isFreshPosting()` runs with `published_at` 2026-12-10 and no `site_updated_at`
- **THEN** the result is `true`

#### Scenario: Recent update makes an old posting fresh

- **WHEN** `isFreshPosting()` runs with `published_at` 2026-11-20 and `site_updated_at` 2026-12-14
- **THEN** the result is `true`

#### Scenario: Old posting is not fresh

- **WHEN** `isFreshPosting()` runs with `published_at` 2026-12-02 and no `site_updated_at`
- **THEN** the result is `false`

#### Scenario: SQL condition selects the same postings

- **GIVEN** 4 postings with the dates of change `261217-1358` `design.md` §2
- **WHEN** the test selects the postings with `freshPostingSql(now)`
- **THEN** the result has the 2 postings that `isFreshPosting()` gives as fresh

### Requirement: Freshness index

The database SHALL have the index `vacancy_posting_fresh_idx` on `coalesce(site_updated_at, published_at)` of `vacancy_posting`.

#### Scenario: Index exists after the migration

- **WHEN** the test reads `pg_indexes` after `db:deploy`
- **THEN** `vacancy_posting_fresh_idx` exists, and its definition has `COALESCE(site_updated_at, published_at)`
