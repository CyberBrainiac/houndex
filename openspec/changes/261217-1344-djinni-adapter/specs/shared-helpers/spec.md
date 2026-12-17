# Delta for shared-helpers

## ADDED Requirements

### Requirement: Kyiv local time

`parseKyivDateTime(text)` SHALL read a date and time with no offset (`YYYY-MM-DDTHH:mm:ss` with optional fractions of a second) as the local time of `Europe/Kyiv`, and return the same instant as a `Date`. It SHALL return `null` for a text with an offset or a text that is not a date.

#### Scenario: Winter time

- **WHEN** `parseKyivDateTime('2026-12-16T16:22:17.562600')` runs
- **THEN** the result is 2026-12-16T14:22:17.562Z

#### Scenario: Summer time

- **WHEN** `parseKyivDateTime('2026-07-01T12:00:00')` runs
- **THEN** the result is 2026-07-01T09:00:00.000Z

#### Scenario: Text with an offset is refused

- **WHEN** `parseKyivDateTime('2026-07-01T12:00:00+03:00')` and `parseKyivDateTime('yesterday')` run
- **THEN** both results are `null`
