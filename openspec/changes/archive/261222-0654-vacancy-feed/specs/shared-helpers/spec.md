# Delta for shared-helpers

## ADDED Requirements

### Requirement: Kyiv date text

`formatKyivDate(iso)` SHALL give the day, the short month and the year of an ISO time in `Europe/Kyiv`. `formatKyivDateTime(iso)` SHALL also give the hour and the minute.

#### Scenario: Date text in winter

- **WHEN** a unit test calls the 2 helpers with `2026-12-22T08:05:00Z`
- **THEN** the results are `22 Dec 2026` and `22 Dec 2026, 10:05`

#### Scenario: Date text of the next day in Kyiv

- **WHEN** a unit test calls the 2 helpers with `2026-07-01T21:30:00Z`
- **THEN** the results are `2 Jul 2026` and `2 Jul 2026, 00:30`
