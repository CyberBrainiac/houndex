# Delta for dou-adapter

## MODIFIED Requirements

### Requirement: Deletion of the data of a site

`deleteSiteData(prisma, site)` SHALL delete, in one transaction, the `posting_match` rows and the postings of the given site, the vacancies that have no posting left with their user statuses, and the snapshots of the site. It SHALL NOT change the data of other sites.

#### Scenario: DOU data is deleted

- **GIVEN** a `dou` posting and a `happymonday` posting with their own vacancies and matches, a vacancy with one `dou` posting and one `happymonday` posting, and one snapshot of each site
- **WHEN** `deleteSiteData(prisma, 'dou')` runs
- **THEN** no `dou` posting and no match of a `dou` posting is left
- **AND** the vacancy of the `dou` posting alone is deleted
- **AND** the `dou` snapshot is deleted
- **AND** the other vacancies, the `happymonday` postings, matches and snapshot, and the site queries are left

#### Scenario: Status does not block the deletion

- **GIVEN** User A has the status `applied` for the vacancy of the `dou` posting alone, and for the vacancy with the 2 postings
- **WHEN** `deleteSiteData(prisma, 'dou')` runs
- **THEN** `user_vacancy` has only the status of the vacancy with the `happymonday` posting

#### Scenario: Unknown site is refused

- **WHEN** the delete command runs with the argument `work`
- **THEN** it ends with the exit code 1 and deletes nothing
