# front-pages

## Purpose

The front app has a fixed list of pages with their addresses, titles, access levels and navigation. Each page opens, also when its feature has no data.

Shared data of the examples:

- "The page list" is this table. The first heading is the `h1` of the first render.

| Path                      | Access   | Title              | First heading                   |
| ------------------------- | -------- | ------------------ | ------------------------------- |
| `/`                       | public   | `Houndex`          | `A good nose for IT vacancies.` |
| `/sign-in`                | public   | Sign in            | Sign in to Houndex              |
| `/privacy`                | public   | Privacy policy     | Privacy policy                  |
| `/terms`                  | public   | Terms of use       | Terms of use                    |
| `/unsubscribe`            | public   | Email digest       | Email digest                    |
| `/vacancies`              | customer | Vacancies          | Vacancies                       |
| `/vacancies/[id]`         | customer | Vacancy            | Vacancy                         |
| `/applications`           | customer | Applications       | Applications                    |
| `/search-requests`        | customer | Search requests    | Search requests                 |
| `/search-requests/new`    | customer | New search request | New search request              |
| `/search-requests/[id]`   | customer | Search request     | Search request                  |
| `/settings`               | customer | Account            | Account                         |
| `/settings/notifications` | customer | Notifications      | Notifications                   |
| `/settings/agent-access`  | customer | Agent access       | Agent access                    |
| `/admin/scrape-status`    | admin    | Scrape status      | Scrape status                   |

- The tests use `1` as the ID in an address.
- "The demo customer", "the demo admin" and "no session" are the shared data of the capability `front-access`.
- The journey tests run the front app with the mock back app. "A signed-in customer" is a browser with the session cookie of the mock back app.

## Requirements

### Requirement: Title and heading of each page

Each page of the page list SHALL have its title, one `main` element and one `h1` with the first heading. The browser tab SHALL show the title and ` | Houndex`. The tab of `/` SHALL show `Houndex`.

#### Scenario: Pages show their titles and headings

- **GIVEN** the session of the demo admin
- **WHEN** the test renders each page of the page list, except `/sign-in`
- **THEN** each page has one `main` element and one `h1` with the text of the table
- **AND** `metadata.title` of each page, except `/`, is the title of the table

#### Scenario: Title in the browser tab (journey)

- **WHEN** a person opens `/privacy`, and then `/`
- **THEN** the title of the tab is `Privacy policy | Houndex`, and then `Houndex`

### Requirement: Guard of each protected page

Each page with the access `customer` or `admin` SHALL refuse a person with no session. Each page with the access `admin` SHALL also refuse a customer.

#### Scenario: Each protected page needs a session (SEC-01.6)

- **GIVEN** no session
- **WHEN** the test calls each page of `ROUTE_ACCESS` with the access `customer` or `admin`
- **THEN** each page redirects to `/sign-in?next=<the encoded path of the page>`

#### Scenario: Each admin page refuses a customer (SEC-01.4)

- **GIVEN** the session of the demo customer
- **WHEN** the test calls each page of `ROUTE_ACCESS` with the access `admin`
- **THEN** each page calls `notFound()`

#### Scenario: Session of the back app opens a page (journey)

- **GIVEN** a signed-in customer
- **WHEN** the customer opens `/vacancies/5`
- **THEN** the browser shows `/vacancies/5`

#### Scenario: Refused visit gets a redirect status (SEC-01.6) (journey)

- **GIVEN** no session
- **WHEN** the client sends `GET /vacancies` to the front app and follows no redirect
- **THEN** the front app returns `307` with the `Location` `/sign-in?next=%2Fvacancies`

#### Scenario: Sign-out closes the protected pages (SEC-01.6) (journey)

- **GIVEN** a signed-in customer on `/vacancies`
- **WHEN** the person opens the menu `Account`, clicks `Sign out`, and then goes back in the browser
- **THEN** the browser shows the sign-in page

### Requirement: Wrong ID in an address

A page with `[id]` SHALL show the not found page when `parseId()` gives `null` for the ID. The guard SHALL run first.

#### Scenario: Wrong ID shows the not found page

- **GIVEN** the session of the demo customer
- **WHEN** the test calls the pages `/vacancies/[id]` and `/search-requests/[id]` with the ID `abc`, and then `0`
- **THEN** each page calls `notFound()`

#### Scenario: Wrong ID with no session opens the sign-in page (SEC-01.6)

- **GIVEN** no session
- **WHEN** the test calls the page `/vacancies/[id]` with the ID `abc`
- **THEN** the page redirects to `/sign-in?next=%2Fvacancies%2Fabc`

### Requirement: Main navigation

The header SHALL have the link `Houndex` to `/`. A person with a session SHALL also see the navigation `Main` with the links `Vacancies`, `Applications` and `Search requests`. The public pages and the protected pages SHALL show the same header.

#### Scenario: Navigation of a customer

- **GIVEN** the session of the demo customer
- **WHEN** the person opens a protected page
- **THEN** the navigation has 3 links: `/vacancies`, `/applications` and `/search-requests`

#### Scenario: Navigation of an admin

- **GIVEN** the session of the demo admin
- **WHEN** the person opens a protected page
- **THEN** the navigation has the same 3 links

### Requirement: Active item of a navigation

`NavLinks` SHALL set `aria-current="page"` on one item: the item with the longest `href` that is the path or a parent of the path. It SHALL set it on no item when no `href` fits.

#### Scenario: Item of a child page is active

- **GIVEN** the items `/vacancies` and `/settings`
- **WHEN** the path is `/vacancies/5`
- **THEN** only the link `/vacancies` has `aria-current="page"`

#### Scenario: Longest address wins

- **GIVEN** the items `/settings`, `/settings/notifications` and `/settings/agent-access`
- **WHEN** the path is `/settings/notifications`
- **THEN** only the link `/settings/notifications` has `aria-current="page"`

#### Scenario: Similar address is not active

- **GIVEN** the item `/vacancies`
- **WHEN** the path is `/vacancies-archive`
- **THEN** no link has `aria-current`

### Requirement: No index of the protected pages

The layout of the protected pages SHALL tell the search engines not to index the pages.

#### Scenario: Robots value of the protected pages

- **WHEN** the test reads `metadata.robots` of the layout `(protected)`
- **THEN** the value is `{ index: false, follow: false }`

### Requirement: Public header and footer

The header of the public pages SHALL show the call to action `Sign in` to a person with no session. It SHALL show the navigation and the account menu to a person with a session. The footer SHALL have the links `Privacy policy`, `Terms of use` and `Source code`.

#### Scenario: Header with no session

- **GIVEN** no session
- **WHEN** the person opens a public page
- **THEN** the header has only the links `Houndex` to `/` and `Sign in` to `/sign-in`
- **AND** the link `Sign in` has the class `bg-action`, as the main action of the home page
- **AND** the footer has the links to `/privacy`, `/terms` and `https://github.com/CyberBrainiac/houndex`

#### Scenario: Header with a session

- **GIVEN** the session of the demo customer
- **WHEN** the person opens a public page
- **THEN** the header has the navigation `Main` and the button `Account`
- **AND** the header has no link `Sign in`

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

### Requirement: Placeholder of the legal pages

The pages `/privacy` and `/terms` SHALL show the text `The text of this page is not ready yet.` until the legal text exists.

#### Scenario: Legal pages open with no session

- **GIVEN** no session
- **WHEN** the person opens `/privacy`, and then `/terms`
- **THEN** each page shows `The text of this page is not ready yet.`

### Requirement: Account menu

The header SHALL show the button `Account` to a person with a session. The button SHALL open a panel with the name, the email, the link `Settings` and the button `Sign out`. An admin SHALL also see the link `Scrape status`.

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

### Requirement: Open and close of a header menu

`HeaderMenu` SHALL show its panel only after a click on its button. It SHALL close the panel after a second click, Escape, a click outside the menu or a click on a link of the panel.

#### Scenario: Button opens and closes the panel

- **GIVEN** a `HeaderMenu` with the label `Menu` and the open label `Close`
- **WHEN** the person clicks `Menu`, and then `Close`
- **THEN** the button has `aria-expanded="true"` and the panel shows, and then the button has `aria-expanded="false"` and the panel does not show

#### Scenario: Escape closes the panel

- **GIVEN** an open `HeaderMenu`
- **WHEN** the person presses Escape
- **THEN** the panel does not show
- **AND** the button of the menu has the focus

#### Scenario: Click outside closes the panel

- **GIVEN** an open `HeaderMenu`
- **WHEN** the person clicks a part of the page outside the menu
- **THEN** the panel does not show

#### Scenario: Link of the panel closes the panel

- **GIVEN** an open `HeaderMenu` with a link
- **WHEN** the person clicks the link
- **THEN** the panel does not show

### Requirement: Menu on a narrow screen

On a screen narrower than 768px, the header SHALL show the button `Menu` in place of the navigation and the button `Account`. The panel of `Menu` SHALL have the items of both.

#### Scenario: Menu on a phone (journey)

- **GIVEN** a signed-in customer, and a screen of 390px
- **WHEN** the person opens `/vacancies` and clicks `Menu`
- **THEN** the page shows the links `Vacancies`, `Applications`, `Search requests` and `Settings`, and the button `Sign out`
- **AND** the page has no horizontal scroll

#### Scenario: Navigation on a tablet (journey)

- **GIVEN** a signed-in customer, and a screen of 834px
- **WHEN** the person opens `/vacancies`
- **THEN** the header shows the navigation `Main` and the button `Account`
- **AND** the header does not show the button `Menu`

### Requirement: Fields of the session in the header

The header SHALL give only the name and the email of the session to the browser.

#### Scenario: Page has no ID of the session (SEC-02.5) (journey)

- **GIVEN** a signed-in customer
- **WHEN** the client sends `GET /vacancies` to the front app
- **THEN** the response has `customer@demo.example`
- **AND** the response does not have the session ID `demo-customer`

### Requirement: Pages of errors have no header

An error or a `notFound()` of a protected page SHALL show the error screen or the not found page of `src/app/` with no header.

#### Scenario: Protected part has no error files

- **WHEN** the test reads the files of the folder `apps/front/src/app/(app)`
- **THEN** the folder has no `error.tsx` and no `not-found.tsx`

#### Scenario: Not found page of a protected address has no header (journey)

- **GIVEN** a signed-in customer
- **WHEN** the person opens `/vacancies/abc`
- **THEN** the front app returns `404`
- **AND** the page shows `This page does not exist.` and the link `Go to the home page`
- **AND** the page has no header and no navigation `Main`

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
