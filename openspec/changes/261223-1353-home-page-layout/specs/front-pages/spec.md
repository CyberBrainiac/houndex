# Delta for front-pages

## ADDED Requirements

### Requirement: Parts of the home page

The page `/` SHALL have 7 parts below the introduction. Each part SHALL have an `h2`.

#### Scenario: Headings of the parts

- **WHEN** a person opens `/`
- **THEN** the page has these `h2` headings in this order: `Many vacancies, one list.`, `How it works`, `Not one more aggregator.`, `A tracker that fills itself.`, `Works with your AI agent.`, `Your data stays yours.` and `Houndex is free.`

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

### Requirement: Benefits of Houndex

The part `Not one more aggregator.` SHALL show the benefits of Houndex in a `Carousel`. It SHALL NOT compare Houndex with another product.

#### Scenario: Cards of the benefits

- **WHEN** a person opens `/`
- **THEN** the carousel `Benefits of Houndex` has 7 cards: `Direct source links`, `Highly customizable`, `Automatic deduplication`, `Targeted notifications`, `Freshness control`, `Unbiased ranking` and `Application tracking`
- **AND** the part has no table

#### Scenario: Customizable notifications

- **WHEN** a person opens `/`
- **THEN** the card `Highly customizable` shows `Choose the sources of your notifications, their frequency and even the exact time.`

### Requirement: Carousel

`Carousel` SHALL show whole cards in the middle and one cut card on each side. The arrows and a swipe SHALL move the cards by one place in a loop. The cards SHALL NOT move by themselves.

#### Scenario: Next arrow moves the cards

- **GIVEN** a `Carousel` with 7 cards and the item name `benefit`
- **WHEN** the person clicks the button `Next benefit`
- **THEN** the second card is the first whole card
- **AND** the text for screen readers is `Benefit 2 of 7`

#### Scenario: Previous arrow goes around the start

- **GIVEN** a `Carousel` with 7 cards that shows the first card as the first whole card
- **WHEN** the person clicks the button `Previous benefit`
- **THEN** the last card is the first whole card

#### Scenario: Swipe moves the cards

- **GIVEN** a `Carousel` with 7 cards
- **WHEN** the person swipes to the left, and then to the right
- **THEN** the carousel shows the next card first, and then the first card again

#### Scenario: Number of visible cards (journey)

- **WHEN** a person opens `/` on a screen of 1280px, 834px, and then 390px
- **THEN** the carousel shows 5, 4, and then 3 cards
- **AND** the screen cuts the first and the last visible card on each screen

#### Scenario: Cards outside the screen are hidden (journey)

- **WHEN** a person opens `/` on a screen of 390px
- **THEN** 4 of the 7 cards have `visibility: hidden`

#### Scenario: Reduced motion of the carousel (journey)

- **GIVEN** the browser has `prefers-reduced-motion: reduce`
- **WHEN** a person opens `/`
- **THEN** the cards of the carousel have no transition

### Requirement: Template of the application list

The part `A tracker that fills itself.` SHALL show a template of the application list with the statuses and the author of each update. The template SHALL NOT show data of a real application or an invented application.

#### Scenario: Agent updates the statuses

- **WHEN** a person opens `/`
- **THEN** the list has a row with the status `Tech interview` and the text `Updated by your agent. Before: HR interview`
- **AND** the list has a row with the text `Updated by you`
- **AND** the part shows `The agent changes a status only after you allow it.`

#### Scenario: Template shows no real application

- **WHEN** a person opens `/`
- **THEN** each row of the list shows `[Vacancy title]` and `[Company name]`
- **AND** the part shows `This is the template of the list. It shows no real application.`

### Requirement: Home page on each screen

The page `/` SHALL fit the width of a desktop, a tablet and a phone.

#### Scenario: No horizontal scroll (journey)

- **WHEN** a person opens `/` on a screen of 1280px, 834px, and then 390px
- **THEN** the page has no horizontal scroll on each screen

#### Scenario: Last part is centered (journey)

- **WHEN** a person opens `/` on a screen of 1280px
- **THEN** the title, the text and the main action of the part `Houndex is free.` have the same center as the part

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
