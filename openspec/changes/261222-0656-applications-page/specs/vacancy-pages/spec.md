# Delta for vacancy-pages

Shared data of the examples:

- The search request R1 and the vacancies V1 to V7 are the shared data of change `261222-0654`. V4 and V5 have the status `applied`. V5 is closed.

## ADDED Requirements

### Requirement: Vacancies of the applications page

`listApplications()` SHALL give each vacancy with the status `applied`, `interview` or `rejected`, with the newest publication date first. A closed vacancy and a vacancy that fits no search request SHALL stay in the list.

#### Scenario: Closed vacancy stays in the applications

- **WHEN** the code calls `listApplications()`
- **THEN** the result is V4 and V5 in this order

#### Scenario: Deleted search request keeps the applications

- **GIVEN** the store has no search request
- **WHEN** the code calls `listApplications()`
- **THEN** the result is V4 and V5 in this order

### Requirement: Applications page

The page `/applications` SHALL show the applications in the sections `Interview`, `Applied` and `Rejected` with the number of vacancies. It SHALL NOT show an empty section.

#### Scenario: Applications in sections

- **WHEN** a customer opens `/applications`
- **THEN** the page shows the section `Applied (2)` with `Frontend developer` and `React intern`
- **AND** the item `React intern` shows `Closed` and links to `/vacancies/5`
- **AND** the page has no section `Interview` and no section `Rejected`

#### Scenario: Status change moves an application

- **GIVEN** a customer opened `/applications`
- **WHEN** the customer selects `Interview` in the control of `Frontend developer`
- **THEN** the page shows `Interview (1)` with `Frontend developer`, and then `Applied (1)`

#### Scenario: No application

- **GIVEN** the store has no vacancy
- **WHEN** a customer opens `/applications`
- **THEN** the page shows `You have no applications. Set the status "Applied" on the page of a vacancy.`
- **AND** the page has the link `Open vacancies` to `/vacancies`

#### Scenario: Applications do not load

- **GIVEN** `listApplications()` rejects one time with an `ApiError` of the code `NETWORK_ERROR`
- **WHEN** a customer opens `/applications` and clicks `Try again`
- **THEN** the page first shows an error block with `Cannot reach the server. Try again later.`
- **AND** the page then shows the section `Applied (2)`
