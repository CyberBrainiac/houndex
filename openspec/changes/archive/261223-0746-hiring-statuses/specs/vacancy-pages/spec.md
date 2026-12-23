# Delta for vacancy-pages

## MODIFIED Requirements

### Requirement: Filter form

The feed SHALL show a form with the fields `Status`, `Minimum salary, USD` and `Keyword`. The button `Apply filters` SHALL open `/vacancies` with the values and with no page number.

#### Scenario: Form shows the filters of the address

- **GIVEN** the filters are `{ status: 'applied', minSalary: 2000, page: 2 }`
- **WHEN** the page shows the form
- **THEN** `Status` has the value `applied` and `Minimum salary, USD` has the value `2000`
- **AND** `Keyword` has the options `All`, `react` and `next.js`
- **AND** the link `Clear the filters` opens `/vacancies`

#### Scenario: Customer applies a filter (journey)

- **GIVEN** a customer in the demo mode on `/vacancies`
- **WHEN** the customer selects `Applied` in `Status`, clicks `Apply filters`, and then goes back in the browser
- **THEN** the address has `status=applied`, and then no filter
- **AND** `Status` shows `Applied`, and then `All`

#### Scenario: Filter has all statuses

- **WHEN** a customer opens `/vacancies`
- **THEN** the options of `Status` are `All`, `New`, `Viewed`, `Applied`, `HR interview`, `Test task`, `Tech interview`, `C level interview`, `Offer`, `Rejected` and `Not interested` in this order

### Requirement: Empty feed

An empty feed SHALL tell the reason and SHALL give the next step.

#### Scenario: Customer has no search request

- **GIVEN** the store has no search request
- **WHEN** a customer opens `/vacancies`
- **THEN** the page shows `You have no search requests.` and the link `Create a search request` to `/search-requests/new`

#### Scenario: Filters match no vacancy

- **WHEN** a customer opens `/vacancies?status=offer`
- **THEN** the page shows `No vacancies match the filters.` and the link `Clear the filters`

#### Scenario: Search found no vacancy

- **GIVEN** the store has R1 and no vacancy
- **WHEN** a customer opens `/vacancies`
- **THEN** the page shows `No vacancies yet. Houndex searches at 10:00 and 18:00 Kyiv time.`

### Requirement: Status control

`StatusControl` SHALL show the status of the vacancy. A change of the value SHALL save the new status at once. After an error, the control SHALL show the old status and an alert.

#### Scenario: Customer sets a status

- **GIVEN** a customer opened `/vacancies/3`
- **WHEN** the customer selects `Applied` in `Status`
- **THEN** the store has V3 with the status `applied`
- **AND** the control shows `Applied`

#### Scenario: Control has the statuses of a customer

- **WHEN** the page shows the control of V3
- **THEN** the options are `Viewed`, `Applied`, `HR interview`, `Test task`, `Tech interview`, `C level interview`, `Offer`, `Rejected` and `Not interested` in this order

#### Scenario: Status does not save

- **GIVEN** `setVacancyStatus()` rejects with an `ApiError` of the code `NETWORK_ERROR`
- **WHEN** the customer selects `Applied` in the control of V3
- **THEN** an alert shows `Cannot reach the server. Try again later.`
- **AND** the control shows `Viewed`

### Requirement: Button that hides a vacancy

Each card of the feed SHALL have the button `Not interested`, except a card with that status. The button SHALL set the status `not_interested`, and the card SHALL go away from the feed.

#### Scenario: Customer hides a vacancy

- **GIVEN** the feed shows V1, V3 and V4
- **WHEN** the customer clicks `Not interested` on the card of V1
- **THEN** the feed shows `2 vacancies` and the cards of V3 and V4

#### Scenario: Hidden vacancy has no button

- **WHEN** a customer opens `/vacancies?status=not_interested`
- **THEN** the card of V7 has no button `Not interested`

#### Scenario: Status of the page shows in the feed (journey)

- **GIVEN** a customer in the demo mode opened the first vacancy of the feed
- **WHEN** the customer selects `Tech interview` in `Status` and opens `Vacancies` in the navigation
- **THEN** the card of the vacancy shows `Tech interview`

### Requirement: Vacancies of the applications page

`listApplications()` SHALL give each vacancy with a status of an application: `applied`, `hr_interview`, `test_task`, `tech_interview`, `c_level_interview`, `offer` or `rejected`. The newest publication date SHALL come first. A closed vacancy and a vacancy that fits no search request SHALL stay in the list.

#### Scenario: Closed vacancy stays in the applications

- **WHEN** the code calls `listApplications()`
- **THEN** the result is V4 and V5 in this order

#### Scenario: Deleted search request keeps the applications

- **GIVEN** the store has no search request
- **WHEN** the code calls `listApplications()`
- **THEN** the result is V4 and V5 in this order

#### Scenario: Each hiring stage is an application

- **GIVEN** the store has one vacancy for each of the 10 statuses
- **WHEN** the code calls `listApplications()`
- **THEN** the result has the 7 vacancies with a status of an application
- **AND** the result has no vacancy with the status `new`, `viewed` or `not_interested`

### Requirement: Applications page

The page `/applications` SHALL show the applications in one section for each status, with the number of vacancies. The order SHALL be `Offer`, `C level interview`, `Tech interview`, `Test task`, `HR interview`, `Applied` and `Rejected`. The page SHALL NOT show an empty section.

#### Scenario: Applications in sections

- **WHEN** a customer opens `/applications`
- **THEN** the page shows the section `Applied (2)` with `Frontend developer` and `React intern`
- **AND** the item `React intern` shows `Closed` and links to `/vacancies/5`
- **AND** the page has no other section

#### Scenario: Status change moves an application

- **GIVEN** a customer opened `/applications`
- **WHEN** the customer selects `HR interview` in the control of `Frontend developer`
- **THEN** the page shows `HR interview (1)` with `Frontend developer`, and then `Applied (1)`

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

#### Scenario: Latest hiring stage comes first

- **GIVEN** the store has one vacancy for each of the 7 statuses of an application
- **WHEN** a customer opens `/applications`
- **THEN** the sections are `Offer (1)`, `C level interview (1)`, `Tech interview (1)`, `Test task (1)`, `HR interview (1)`, `Applied (1)` and `Rejected (1)` in this order
