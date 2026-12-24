# Delta for back-config

## ADDED Requirements

### Requirement: Saved pages variable

`parseEnv()` SHALL accept `SCRAPER_SAVE_PAGES` with `true` or no value. Each other value SHALL throw an `EnvError` that names the variable.

#### Scenario: Saved pages are on

- **WHEN** `parseEnv({ ...base, SCRAPER_SAVE_PAGES: 'true' })` runs
- **THEN** the result has `SCRAPER_SAVE_PAGES: 'true'`

#### Scenario: Saved pages are off by default

- **WHEN** `parseEnv(base)` runs
- **THEN** the result has no `SCRAPER_SAVE_PAGES`

#### Scenario: Wrong value stops the start (SEC-07.3)

- **WHEN** `parseEnv({ ...base, SCRAPER_SAVE_PAGES: 'yes' })` runs
- **THEN** it throws an `EnvError`
- **AND** the message has `SCRAPER_SAVE_PAGES`
