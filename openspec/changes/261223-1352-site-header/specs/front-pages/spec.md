# Delta for front-pages

## ADDED Requirements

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

- **GIVEN** a person with the demo session of a customer, and a screen of 390px
- **WHEN** the person opens `/vacancies` and clicks `Menu`
- **THEN** the page shows the links `Vacancies`, `Applications`, `Search requests` and `Settings`, and the button `Sign out`
- **AND** the page has no horizontal scroll

#### Scenario: Navigation on a tablet (journey)

- **GIVEN** a person with the demo session of a customer, and a screen of 834px
- **WHEN** the person opens `/vacancies`
- **THEN** the header shows the navigation `Main` and the button `Account`
- **AND** the header does not show the button `Menu`

### Requirement: Fields of the session in the header

The header SHALL give only the name and the email of the session to the browser.

#### Scenario: Page has no ID of the session (SEC-02.5) (journey)

- **GIVEN** a person with the demo session of a customer
- **WHEN** the client sends `GET /vacancies` to the front app
- **THEN** the response has `customer@demo.example`
- **AND** the response does not have the session ID `demo-customer`

### Requirement: Pages of errors have no header

An error or a `notFound()` of a protected page SHALL show the error screen or the not found page of `src/app/` with no header.

#### Scenario: Protected part has no error files

- **WHEN** the test reads the files of the folder `apps/front/src/app/(protected)`
- **THEN** the folder has no `error.tsx` and no `not-found.tsx`

#### Scenario: Not found page of a protected address has no header (journey)

- **GIVEN** a person with the demo session of a customer
- **WHEN** the person opens `/vacancies/abc`
- **THEN** the front app returns `404`
- **AND** the page shows `This page does not exist.` and the link `Go to the home page`
- **AND** the page has no header and no navigation `Main`

## MODIFIED Requirements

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

#### Scenario: Sign-in opens the page of the first visit (journey)

- **GIVEN** no session
- **WHEN** a person opens `/vacancies/5` and clicks `Continue as a demo customer`
- **THEN** the browser shows `/vacancies/5`

#### Scenario: Refused visit gets a redirect status (SEC-01.6) (journey)

- **GIVEN** no session
- **WHEN** the client sends `GET /vacancies` to the front app and follows no redirect
- **THEN** the front app returns `307` with the `Location` `/sign-in?next=%2Fvacancies`

#### Scenario: Sign-out closes the protected pages (SEC-01.6) (journey)

- **GIVEN** a person with the demo session of a customer on `/vacancies`
- **WHEN** the person opens the menu `Account`, clicks `Sign out`, and then goes back in the browser
- **THEN** the browser shows the sign-in page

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

## REMOVED Requirements

### Requirement: Pages of errors keep the navigation

Reason: the error pages show no header. "Pages of errors have no header" replaces this requirement.
