# Delta for front-pages

## ADDED Requirements

### Requirement: Parts of the home page

The page `/` SHALL have 6 parts below the introduction. Each part SHALL have an `h2`.

#### Scenario: Headings of the parts

- **WHEN** a person opens `/`
- **THEN** the page has these `h2` headings in this order: `Many vacancies, one list.`, `How it works`, `Not one more aggregator.`, `Works with your AI agent.`, `Your data stays yours.` and `Houndex is free.`

#### Scenario: Link to the steps

- **WHEN** a person opens `/`
- **THEN** the page has the link `See how it works` to `#how-it-works`
- **AND** the part `How it works` has the ID `how-it-works` and a list of 3 steps

#### Scenario: AI agents and the source code

- **WHEN** a person opens `/`
- **THEN** the part `Works with your AI agent.` shows `Connect Claude or another agent that supports MCP.`
- **AND** the part `Your data stays yours.` has the link `Read the code` to `https://github.com/CyberBrainiac/houndex`

### Requirement: Template of a vacancy card

The part `Many vacancies, one list.` SHALL show a template of a vacancy card. The template SHALL NOT show data of a real vacancy or an invented vacancy.

#### Scenario: Template shows field names

- **WHEN** a person opens `/`
- **THEN** the card shows `[Vacancy title]` and `[Company name]`
- **AND** the part shows `This is the template of a card. It shows no real vacancy.`
- **AND** the card has no link and no button

### Requirement: Comparison on the home page

The part `Not one more aggregator.` SHALL compare a usual aggregator with Houndex in a table.

#### Scenario: Rows of the comparison

- **WHEN** a person opens `/`
- **THEN** the table has the rows `Links`, `Duplicates`, `Old vacancies`, `Messages`, `Order` and `After the search`
- **AND** each row has one cell for a usual aggregator and one cell for Houndex

### Requirement: Home page on each screen

The page `/` SHALL fit the width of a desktop, a tablet and a phone.

#### Scenario: No horizontal scroll (journey)

- **WHEN** a person opens `/` on a screen of 1280px, 834px, and then 390px
- **THEN** the page has no horizontal scroll on each screen

## MODIFIED Requirements

### Requirement: Home page

The page `/` SHALL tell what Houndex does and SHALL link to the first step of the person. Its first heading SHALL be `A good nose for IT vacancies.`

#### Scenario: Home page with no session

- **GIVEN** no session
- **WHEN** the person opens `/`
- **THEN** the `h1` is `A good nose for IT vacancies.`
- **AND** the page shows the names `Djinni`, `DOU` and `Happy Monday`
- **AND** each main action of the `main` element is the link `Sign in` to `/sign-in`

#### Scenario: Home page with a session

- **GIVEN** the session of the demo customer
- **WHEN** the person opens `/`
- **THEN** each main action of the `main` element is the link `Open vacancies` to `/vacancies`
- **AND** the `main` element has no link `Sign in`
