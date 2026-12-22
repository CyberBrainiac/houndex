# Delta for vacancy-pages

Shared data of the examples:

- The search request R1 and the vacancies V1 to V7 are the shared data of change `261222-0654`.
- V1 has the description `We build a web app.`, an empty line and `You know React.`, and the HR email `hr@acme.example`. V3 has no HR email.

## ADDED Requirements

### Requirement: Data of one vacancy

`getVacancy(id)` SHALL give all data of a vacancy, also when it is closed or hidden. `getVacancy()` and `setVacancyStatus()` SHALL reject with an `ApiError` of the code `RESOURCE_NOT_FOUND` for an unknown ID.

#### Scenario: Closed vacancy has data

- **WHEN** the code calls `getVacancy(5)`
- **THEN** the result has the title `React intern` and `closed: true`

#### Scenario: Unknown ID is refused (SEC-01.2)

- **WHEN** the code calls `getVacancy(99)` and `setVacancyStatus(99, 'applied')`
- **THEN** each call rejects with an `ApiError` with `status: 404` and the message `Vacancy 99 not found`

### Requirement: Vacancy page

The page `/vacancies/[id]` SHALL show the title, the company, the salary, the place and the 2 dates. It SHALL also show the links to the sites, the description, the HR email and the link `Back to vacancies`.

#### Scenario: Page of a vacancy

- **WHEN** a customer opens `/vacancies/1`
- **THEN** the page first shows the heading `Vacancy` and `Loading…`
- **AND** the page then shows the heading `React developer`, `Acme`, `2000–3000 USD`, `Open on Djinni` and `HR contact: hr@acme.example`
- **AND** the description has 2 paragraphs

#### Scenario: Vacancy with no HR email

- **WHEN** a customer opens `/vacancies/3`
- **THEN** the page does not show `HR contact`

#### Scenario: HTML in a description stays text (SEC-03.4)

- **GIVEN** a vacancy with the description `<img src=x onerror=alert(1)>`
- **WHEN** a customer opens its page
- **THEN** the page shows the text `<img src=x onerror=alert(1)>` and has no `img` element

#### Scenario: Page of a closed vacancy

- **WHEN** a customer opens `/vacancies/5`
- **THEN** the page shows `This vacancy is closed.`

#### Scenario: Unknown vacancy (SEC-01.2)

- **WHEN** a customer opens `/vacancies/99`
- **THEN** the page shows an error block with `Vacancy 99 not found` and no button `Try again`
- **AND** the page has the link `Back to vacancies` to `/vacancies`

### Requirement: First visit of a vacancy

The page of a vacancy with the status `new` SHALL set the status `viewed`. It SHALL NOT change another status.

#### Scenario: New vacancy becomes viewed

- **WHEN** a customer opens `/vacancies/1`
- **THEN** the store has V1 with the status `viewed`

#### Scenario: Other status stays

- **WHEN** a customer opens `/vacancies/4`
- **THEN** the store has V4 with the status `applied`

### Requirement: Status control

`StatusControl` SHALL show the status of the vacancy. A change of the value SHALL save the new status at once. After an error, the control SHALL show the old status and an alert.

#### Scenario: Customer sets a status

- **GIVEN** a customer opened `/vacancies/3`
- **WHEN** the customer selects `Applied` in `Status`
- **THEN** the store has V3 with the status `applied`
- **AND** the control shows `Applied`

#### Scenario: Control has the statuses of a customer

- **WHEN** the page shows the control of V3
- **THEN** the options are `Viewed`, `Applied`, `Interview`, `Rejected` and `Not interested`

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
- **WHEN** the customer selects `Interview` in `Status` and opens `Vacancies` in the navigation
- **THEN** the card of the vacancy shows `Interview`
