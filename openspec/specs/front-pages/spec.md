# front-pages

## Purpose

The front app has a fixed list of pages with their addresses, titles, access levels and navigation. Each page opens, also when its feature has no data.

Shared data of the examples:

- "The page list" is this table. The first heading is the `h1` of the first render.

| Path                      | Access   | Title              | First heading                                    |
| ------------------------- | -------- | ------------------ | ------------------------------------------------ |
| `/`                       | public   | `Houndex`          | `Find IT vacancies from all sites in one place.` |
| `/sign-in`                | public   | Sign in            | Sign in to Houndex                               |
| `/privacy`                | public   | Privacy policy     | Privacy policy                                   |
| `/terms`                  | public   | Terms of use       | Terms of use                                     |
| `/vacancies`              | customer | Vacancies          | Vacancies                                        |
| `/vacancies/[id]`         | customer | Vacancy            | Vacancy                                          |
| `/applications`           | customer | Applications       | Applications                                     |
| `/search-requests`        | customer | Search requests    | Search requests                                  |
| `/search-requests/new`    | customer | New search request | New search request                               |
| `/search-requests/[id]`   | customer | Search request     | Search request                                   |
| `/settings`               | customer | Account            | Account                                          |
| `/settings/notifications` | customer | Notifications      | Notifications                                    |
| `/settings/agent-access`  | customer | Agent access       | Agent access                                     |
| `/admin/scrape-status`    | admin    | Scrape status      | Scrape status                                    |

- The tests use `1` as the ID in an address.
- "The demo customer", "the demo admin" and "no session" are the shared data of the capability `front-access`.
- The journey tests run with `DEMO_MODE=true`.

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
- **WHEN** the person clicks `Sign out`, and then goes back in the browser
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

The protected pages SHALL show a header with the link `Houndex` to `/` and the navigation `Main`. The navigation SHALL have the links `Vacancies`, `Applications`, `Search requests` and `Settings`. The header SHALL have the button `Sign out`. An admin SHALL also see the link `Scrape status`.

#### Scenario: Navigation of a customer

- **GIVEN** the session of the demo customer
- **WHEN** the person opens a protected page
- **THEN** the navigation has 4 links: `/vacancies`, `/applications`, `/search-requests` and `/settings`
- **AND** the page shows the button `Sign out`

#### Scenario: Navigation of an admin

- **GIVEN** the session of the demo admin
- **WHEN** the person opens a protected page
- **THEN** the navigation also has the link `Scrape status` to `/admin/scrape-status`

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

### Requirement: Demo notice

The protected pages SHALL show the notice `Demo mode: the vacancies are not real, and a page reload deletes your changes.` in an element with `role="note"` while the demo mode is on.

#### Scenario: Notice in the demo mode

- **GIVEN** the demo mode is on, and the session of the demo customer
- **WHEN** the person opens a protected page
- **THEN** the page shows the notice

### Requirement: No index of the protected pages

The layout of the protected pages SHALL tell the search engines not to index the pages.

#### Scenario: Robots value of the protected pages

- **WHEN** the test reads `metadata.robots` of the layout `(protected)`
- **THEN** the value is `{ index: false, follow: false }`

### Requirement: Public header and footer

The public pages SHALL show a header with the link `Houndex` to `/` and a footer with the links `Privacy policy` and `Terms of use`. The header SHALL show `Sign in` to a person with no session, and `Open vacancies` to a person with a session.

#### Scenario: Header with no session

- **GIVEN** no session
- **WHEN** the person opens a public page
- **THEN** the header has the link `Sign in` to `/sign-in`
- **AND** the footer has the links to `/privacy` and `/terms`

#### Scenario: Header with a session

- **GIVEN** the session of the demo customer
- **WHEN** the person opens a public page
- **THEN** the header has the link `Open vacancies` to `/vacancies` and no link `Sign in`

### Requirement: Home page

The page `/` SHALL tell what Houndex does and SHALL link to the first step of the person.

#### Scenario: Home page with no session

- **GIVEN** no session
- **WHEN** the person opens `/`
- **THEN** the page shows the names `Djinni`, `DOU` and `Happy Monday`
- **AND** the `main` element has the link `Sign in` to `/sign-in`

#### Scenario: Home page with a session

- **GIVEN** the session of the demo customer
- **WHEN** the person opens `/`
- **THEN** the `main` element has the link `Open vacancies` to `/vacancies`

### Requirement: Placeholder of the legal pages

The pages `/privacy` and `/terms` SHALL show the text `The text of this page is not ready yet.` until the legal text exists.

#### Scenario: Legal pages open with no session

- **GIVEN** no session
- **WHEN** the person opens `/privacy`, and then `/terms`
- **THEN** each page shows `The text of this page is not ready yet.`

### Requirement: Pages of errors keep the navigation

An error or a `notFound()` of a protected page SHALL show the error screen or the not found page below the main navigation.

#### Scenario: Protected part has its own error files

- **WHEN** the test compares the default exports of `(protected)/error.tsx` and `(protected)/not-found.tsx` with the files of `src/app/`
- **THEN** they are the same components

#### Scenario: Not found page keeps the navigation (journey)

- **GIVEN** a person with the demo session of a customer
- **WHEN** the person opens `/vacancies/abc`
- **THEN** the front app returns `404`
- **AND** the page shows `This page does not exist.` and the navigation `Main`
