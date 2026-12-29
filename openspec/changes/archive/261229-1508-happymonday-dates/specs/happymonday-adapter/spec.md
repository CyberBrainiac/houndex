# Delta for happymonday-adapter

Shared data of the examples:

- `job1` has `published_at` 2026-12-05T12:40:05+00:00 and `updated_at` 2026-12-16T13:16:35+00:00.
- `oldJob` is `job1` with `published_at` 2026-11-10T18:37:00+00:00.

## ADDED Requirements

### Requirement: Age of a Happy Monday vacancy

`toPosting(card)` SHALL give `publishedAt` from `published_at` and `updatedAt: null`. The age of a Happy Monday posting SHALL count from its publication.

#### Scenario: Update time of the feed is not an update

- **WHEN** `toPosting(job1)` runs
- **THEN** the draft has `publishedAt` 2026-12-05T12:40:05Z and `updatedAt: null`
- **AND** `raw.updated_at` is `2026-12-16T13:16:35+00:00`

#### Scenario: Old vacancy with a new update time is not fresh

- **WHEN** `isFreshPosting()` runs at `now` with the dates of the draft of `oldJob`
- **THEN** the result is `false`

#### Scenario: Saved posting loses the update date

- **GIVEN** the database has the posting of `oldJob` with `site_updated_at` 2026-12-16T13:16:35Z
- **WHEN** `save('happymonday', null, [draft of oldJob])` runs at `now`
- **THEN** the posting has `site_updated_at` `null`
- **AND** `matchFeed()` with a `happymonday` site query with the keyword `javascript` returns `{ found: 0, newCount: 0 }`
