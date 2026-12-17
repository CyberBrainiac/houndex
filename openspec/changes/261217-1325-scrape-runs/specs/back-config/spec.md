# Delta for back-config

Shared data of the examples:

- `base` is `{ DATABASE_URL: 'postgresql://u:p@127.0.0.1:5432/db' }` (change `261217-1318`).

## ADDED Requirements

### Requirement: Scraper sites variable

`parseEnv()` SHALL accept `SCRAPER_SITES` as a comma-separated list of values of `Site`, with no repeats. The result SHALL be an array of site IDs. An empty value SHALL give an empty array. The default SHALL be `djinni,dou,happymonday`.

#### Scenario: Missing scraper sites are all sites (SEC-07.3)

- **WHEN** `parseEnv(base)` runs
- **THEN** the result has `SCRAPER_SITES: ['djinni', 'dou', 'happymonday']`

#### Scenario: Empty scraper sites turn all sites off (SEC-07.3)

- **WHEN** `parseEnv({ ...base, SCRAPER_SITES: '' })` runs
- **THEN** the result has `SCRAPER_SITES: []`

#### Scenario: Unknown site stops the start (SEC-07.3)

- **WHEN** `parseEnv({ ...base, SCRAPER_SITES: 'dou,workua' })` runs
- **THEN** it throws an `EnvError`
- **AND** the message has `SCRAPER_SITES`
