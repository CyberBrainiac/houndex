# scrape-maintenance

## Purpose

A daily job of the worker keeps the scraper data small: at 03:00 Kyiv time it deletes the page snapshots that are older than 30 days, in short statements. A later change adds the closing check of the postings with a user status (MVP-10).

Shared data of the examples:

- A database test uses the test database after `db:deploy`. `now` is 2026-12-17T01:00:00Z (03:00 in Kyiv).
- The test runs `DailyMaintenanceJob.handle()` with a fake pg-boss job.

## Requirements

### Requirement: Daily maintenance schedule

`DailyMaintenanceJob` SHALL have the queue `scrape-maintenance`, the schedule `0 3 * * *` in Kyiv time and the options `{ retryLimit: 1, retryDelay: 600 }`.

#### Scenario: Maintenance job has its schedule

- **WHEN** the test builds the handlers of `worker.module.ts`
- **THEN** a handler has the queue `scrape-maintenance`, the schedule `0 3 * * *`, `retryLimit: 1` and `retryDelay: 600`

### Requirement: Old snapshots are deleted

The job SHALL delete each `scrape_snapshot` row with `created_at` older than 30 days, in statements of at most 500 rows until a statement deletes fewer than 500 rows, and SHALL keep the newer rows. It SHALL stop between two statements when the job signal is aborted.

#### Scenario: Old snapshot is deleted and a new one stays

- **GIVEN** a snapshot with `created_at` 2026-11-10 and a snapshot with `created_at` 2026-12-10
- **WHEN** the job runs at `now`
- **THEN** only the snapshot of 2026-12-10 is left
- **AND** the log has a line with the count 1

#### Scenario: Many old snapshots are deleted in parts

- **GIVEN** 1200 snapshots with `created_at` 2026-11-01
- **WHEN** the job runs at `now`
- **THEN** no snapshot is left
- **AND** the job ran 3 delete statements

#### Scenario: Abort stops the deletion

- **GIVEN** 1200 old snapshots, and the job signal aborts after the first statement
- **WHEN** the job runs
- **THEN** 700 snapshots are left
- **AND** the job rejects with the abort reason
