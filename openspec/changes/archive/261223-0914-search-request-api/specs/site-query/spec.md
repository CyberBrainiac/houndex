# Delta for site-query

## MODIFIED Requirements

### Requirement: Active site queries

`SiteQueryService.listActive(site)` SHALL return the active site queries of the site, ordered by `id`. A site query SHALL be active when `pinned` is `true`, or when one or more search request links with no `ended_at` point to it.

#### Scenario: Only pinned site queries are active

- **GIVEN** `site_query` has the `dou` rows 1 (pinned), 2 (not pinned) and 3 (pinned), and no link
- **WHEN** the test calls `listActive('dou')`
- **THEN** the result has the rows 1 and 3, in this order

#### Scenario: Other sites are not listed

- **GIVEN** `site_query` has the pinned rows 1 (`dou`) and 2 (`djinni`)
- **WHEN** the test calls `listActive('djinni')`
- **THEN** the result has the row 2 only

#### Scenario: Linked site query is active

- **GIVEN** the `dou` rows 1 and 2 are not pinned
- **AND** the row 1 has an active link, and the row 2 has only an ended link
- **WHEN** the test calls `listActive('dou')`
- **THEN** the result has the row 1 only
