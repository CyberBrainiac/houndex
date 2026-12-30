# Delta for front-pages

## MODIFIED Requirements

### Requirement: Account menu

The header SHALL show the button `Account` to a person with a session. The button SHALL open a panel with the name, the email, the link `Settings` and the button `Sign out`. An admin SHALL also see the link `Scrape status`. With an empty name, the panel SHALL show the part of the email before `@`. The badge of the button SHALL show the first letter of this text in uppercase.

#### Scenario: Account menu of a customer

- **GIVEN** the session of the demo customer on a protected page
- **WHEN** the person clicks `Account`
- **THEN** the panel shows `Demo customer` and `customer@demo.example`
- **AND** the panel has the link `Settings` to `/settings` and the button `Sign out`
- **AND** the panel has no link `Scrape status`

#### Scenario: Account menu of an admin (SEC-01.4)

- **GIVEN** the session of the demo admin on a protected page
- **WHEN** the person clicks `Account`
- **THEN** the panel also has the link `Scrape status` to `/admin/scrape-status`

#### Scenario: Customer with no name

- **GIVEN** a session with an empty name and the email `anna.k@example.com`
- **WHEN** the person clicks `Account`
- **THEN** the badge of the button is `A`
- **AND** the panel shows `anna.k` and `anna.k@example.com`
