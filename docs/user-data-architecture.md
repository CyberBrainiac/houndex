# User data: tables and API

This page explains the tables of a customer (account, search requests, vacancy statuses) and the filters of the sites. It also explains the endpoints of the back app that use them. It gives the reason for each choice. The exact rules are in the changes `261223-0911` to `261223-0917` (section 7).

**Status:** specified, not built. Each change updates this page when its tables exist.

## 1. The tables in short

New tables:

| Table                       | Your name            | Purpose                                                                                    | Change        |
| --------------------------- | -------------------- | ------------------------------------------------------------------------------------------ | ------------- |
| `app_user`                  | User                 | The main data of a customer: email, name, roles.                                           | `261223-0911` |
| `user_identity`             | –                    | Which Google account belongs to which customer.                                            | `261223-0911` |
| `site_filter_catalog`       | SpecificSiteKeywords | The filters of each site as JSON, with versions. An admin changes them with no migration.  | `261223-0912` |
| `search_request`            | UserSearch           | What the customer searches: keywords, excluded words, minimum salary, chosen site filters. | `261223-0914` |
| `search_request_site_query` | –                    | Which site searches a search request uses now and used before, with the exact site keys.   | `261223-0914` |
| `currency_rate`             | –                    | The USD value of UAH and EUR, for the salary filter.                                       | `261223-0915` |
| `user_vacancy`              | UserVacancies        | The status of a vacancy for one customer.                                                  | `261223-0916` |
| `user_vacancy_event`        | –                    | The history of the statuses, for statistics.                                               | `261223-0916` |

Tables that exist already and that the new tables use:

| Table             | Purpose                                                                             |
| ----------------- | ----------------------------------------------------------------------------------- |
| `site_query`      | One search on one site: the site, one keyword, the filters. All customers share it. |
| `posting_match`   | Which site query found which posting.                                               |
| `vacancy_posting` | One vacancy on one site, with its text and salary.                                  |
| `vacancy`         | One real vacancy. It joins the same vacancy from 2 or more sites.                   |

## 2. Diagrams of the tables

The account and the search:

```mermaid
erDiagram
  app_user ||--o{ user_identity : "signs in with"
  app_user ||--o{ search_request : "has"
  search_request ||--|{ search_request_site_query : "is split into"
  site_query ||--o{ search_request_site_query : "is shared by"

  app_user {
    uuid id PK
    varchar email
    varchar name
    UserRole[] roles
    timestamptz last_sign_in_at
  }
  user_identity {
    int id PK
    uuid user_id FK
    enum provider UK "google"
    varchar provider_user_id UK
  }
  search_request {
    int id PK
    uuid user_id FK
    varchar[] keywords
    varchar[] exclude_words
    int min_salary_usd
    jsonb site_filters
    timestamptz deleted_at
  }
  search_request_site_query {
    int id PK
    int search_request_id FK
    int site_query_id FK
    jsonb site_params "the site keys, for statistics"
    timestamptz created_at
    timestamptz ended_at "null: active"
  }
  site_query {
    int id PK
    enum site
    varchar keyword
    jsonb filters
    char hash UK
  }
```

From the search to the vacancy and its status:

```mermaid
erDiagram
  site_query ||--o{ posting_match : "finds"
  vacancy_posting ||--o{ posting_match : "is found by"
  vacancy ||--|{ vacancy_posting : "is published as"
  vacancy ||--o{ user_vacancy : "has"
  app_user ||--o{ user_vacancy : "sets"
  user_vacancy ||--|{ user_vacancy_event : "keeps the history in"

  user_vacancy {
    uuid user_id PK, FK
    int vacancy_id PK, FK
    enum status
    timestamptz created_at
    timestamptz updated_at
  }
  user_vacancy_event {
    int id PK
    uuid user_id FK
    int vacancy_id FK
    enum status
    timestamptz created_at
  }
```

Two tables have no foreign key to the others:

```mermaid
erDiagram
  site_filter_catalog {
    int id PK
    enum site UK
    int version UK
    jsonb filters
    varchar note
    timestamptz created_at
  }
  currency_rate {
    char currency PK
    numeric usd_rate
    date rate_date
  }
```

## 3. What differs from the first plan

| First plan                                               | Now                                                                                                                      | Reason                                                                                                                                              |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| UserSearch is connected with a vacancy directly.         | The connection goes `search_request` → `search_request_site_query` → `site_query` → `posting_match` → posting → vacancy. | Most of this path exists. The scraper already writes which site query found which posting. A second direct link would keep the same fact two times. |
| UserSearch stores the site keys as JSON for the history. | The link `search_request_site_query` stores them (`site_params`).                                                        | A search request has one row. After an edit, that row would lose the old keys. An edit makes a new link and keeps the old one.                      |
| A change of SpecificSiteKeywords loses the old keys.     | Each change is a new version. The old version stays.                                                                     | You can see which keys Houndex used on each day.                                                                                                    |
| SpecificSiteKeywords stores the keys of the site.        | Each filter has two names: the stable name of Houndex and the key of the site.                                           | The next section shows why.                                                                                                                         |
| UserVacancies connects a user with each vacancy.         | A row exists only when the customer did something. The feed is a query.                                                  | 100 customers with 1000 vacancies each would give 100000 rows that repeat `posting_match`.                                                          |

## 4. How the main parts work

### 4.1 A site renames a key

Example: Djinni renames `exp_level` to `experience`.

| Part of a filter | Before      | After        | Who uses it                               |
| ---------------- | ----------- | ------------ | ----------------------------------------- |
| `name`           | `exp_level` | `exp_level`  | Houndex: search requests and site queries |
| `param`          | `exp_level` | `experience` | Djinni: the URL of the request            |

The admin sends the new JSON to `POST /admin/site-filters/djinni`. The next cycle uses the new key. No search request changes, and the shared site queries stay shared.

```mermaid
sequenceDiagram
  participant A as Admin
  participant B as Back app
  participant D as site_filter_catalog
  participant W as Worker
  participant J as Djinni
  A->>B: POST /admin/site-filters/djinni<br/>baseVersion 1, param "experience"
  B->>B: check the JSON and the rules
  B->>D: insert version 2
  B-->>A: 201 Created
  Note over W: the next cycle, 10:00 or 18:00
  W->>D: read the last version
  W->>J: GET /jobs/?all_keywords=react&experience=2y
```

The checks refuse a wrong JSON:

- a wrong shape: a missing field, an unknown field, a wrong type;
- two filters with the same name or the same site key;
- a site key that the scraper itself uses, for example `page`;
- a filter or an option that disappeared. When the site removes it, the admin marks it `retired: true`;
- an old `baseVersion`: another person saved a version in the meantime.

**One risk stays.** Djinni does not answer with an error for an unknown key. It ignores the key and shows all vacancies (checked on 2026-12-23). So Houndex cannot see a rename by itself: the results only get wider.

### 4.2 A customer saves a search request

```mermaid
flowchart TD
  S(["Customer saves: react, qa<br/>Djinni filter: 2 years"]) --> A["check the limits and the filters"]
  A --> B["split into 6 site queries<br/>3 sites x 2 keywords"]
  B --> C["use the existing rows of site_query<br/>add the missing rows"]
  C --> D["save search_request<br/>and 6 links with the site keys"]
  D --> E["ask the worker to scrape<br/>the site queries that are new"]
  E --> R(["Done"])
```

The excluded words and the minimum salary do not go to the sites. The feed applies them. So a customer with `senior` in the excluded words and a customer without it share the same site query. The site gets one request, not two.

An edit from `react` to `vue` sets `ended_at` on the links of `react` and adds links for `vue`. The scraper stops a site query when no customer has an active link to it.

### 4.3 The customer opens the feed

```mermaid
flowchart LR
  A["search requests<br/>of the customer"] --> B["active links"]
  B --> C["site queries"]
  C --> D["found postings"]
  D --> E["only active, fresh,<br/>no excluded word,<br/>salary is enough"]
  E --> F["one card for<br/>each vacancy"]
  F --> G["add the status"]
```

`GET /vacancies/:id` also gives `foundBy`: the search request, the site, the keyword and the filters that found the vacancy. An old search stays in this list with `active: false`.

A trial on PostgreSQL 18 with 30000 postings and about 7700 vacancies in one feed took about 55 ms. So the feed needs no extra table.

### 4.4 The customer sets a status

The statuses are the same 10 as in the front app. `new` is not in the database: it means that no row exists. Each change writes the current status to `user_vacancy` and one row to `user_vacancy_event`.

## 5. API

All endpoints need a session. A missing object and an object of another customer give the same answer: `404`.

| Endpoint                         | What it does                                                           | Change        |
| -------------------------------- | ---------------------------------------------------------------------- | ------------- |
| `GET /me`                        | The account of the customer                                            | `261223-0911` |
| `DELETE /me`                     | Deletes the account and all its data                                   | `261223-0911` |
| `GET /site-filters`              | The filters of each site for the form                                  | `261223-0912` |
| `GET /admin/site-filters/:site`  | All versions of the filters of a site (admin)                          | `261223-0912` |
| `POST /admin/site-filters/:site` | Saves a new version (admin)                                            | `261223-0912` |
| `GET /search-requests`           | The search requests of the customer                                    | `261223-0914` |
| `POST /search-requests`          | Makes a search request, 2 at most                                      | `261223-0914` |
| `GET /search-requests/:id`       | One search request                                                     | `261223-0914` |
| `PUT /search-requests/:id`       | Changes it                                                             | `261223-0914` |
| `DELETE /search-requests/:id`    | Deletes it and keeps its history                                       | `261223-0914` |
| `PUT /vacancies/:id/status`      | Sets the status of a vacancy                                           | `261223-0916` |
| `GET /vacancies`                 | The feed. Filters: `status`, `minSalary`, `keyword`, `searchRequestId` | `261223-0917` |
| `GET /vacancies/:id`             | All data of a vacancy and `foundBy`                                    | `261223-0917` |
| `GET /applications`              | The vacancies with a status from `applied` to `rejected`               | `261223-0917` |

The fields agree with the types of the front app, so its pages need no new design. Only the bodies of the functions in `*.api.ts` change.

## 6. Why it is built this way

| Question                                                                    | Answer                                                                                                                                                          |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Why is the table `app_user` and not `user`?                                 | `user` is a reserved word of PostgreSQL.                                                                                                                        |
| Why is the ID of a customer a UUID?                                         | The session has a text ID already. A UUID shows no count of customers, and nobody can guess another one.                                                        |
| Why is `user_identity` a separate table?                                    | Google gives a customer an ID that never changes. The email can change. A later sign-in with Telegram adds rows here, and `app_user` stays the same.            |
| Why JSON for the site filters and not normal columns?                       | Each site has other filters, and they change. A column for each filter needs a migration for each change. The code checks the JSON at each write and each read. |
| Why does the customer choose `2y` and not write free text?                  | The value must exist on the site. DOU gives 0 results for an unknown value, and Djinni ignores it.                                                              |
| Why does a deleted search request stay in the database?                     | The vacancy with your status can still show what found it. The deletion of the account deletes everything.                                                      |
| Why does a customer get `404` for a vacancy that the searches did not find? | Else anybody with an account can read all vacancies and HR emails by trying the IDs 1, 2, 3.                                                                    |
| Why is the salary compared in USD with `currency_rate`?                     | The sites give salaries in UAH, USD and EUR. The rates come from the National Bank of Ukraine one time each day.                                                |
| Why does the deletion of a site's data also delete your statuses?           | When a site asks Houndex to stop, its vacancies must go. A status with no vacancy has no meaning.                                                               |

## 7. Order of the work

```mermaid
flowchart LR
  A["0911<br/>account"] --> D["0914<br/>search requests"]
  B["0912<br/>filter catalog"] --> C["0913<br/>filters in the scraper"]
  C --> D
  D --> F["0916<br/>statuses"]
  F --> G["0917<br/>feed"]
  E["0915<br/>currency rates"] --> G
```

| Change        | Title                                                                                                    |
| ------------- | -------------------------------------------------------------------------------------------------------- |
| `261223-0911` | [User account tables and API](../openspec/changes/261223-0911-user-account/proposal.md)                  |
| `261223-0912` | [Site filter catalog](../openspec/changes/261223-0912-site-filter-catalog/proposal.md)                   |
| `261223-0913` | [Site filters in the scraper requests](../openspec/changes/261223-0913-site-filter-requests/proposal.md) |
| `261223-0914` | [Search request tables and API](../openspec/changes/261223-0914-search-request-api/proposal.md)          |
| `261223-0915` | [Currency rates for the salary filter](../openspec/changes/261223-0915-currency-rates/proposal.md)       |
| `261223-0916` | [Vacancy status tables and API](../openspec/changes/261223-0916-vacancy-status-api/proposal.md)          |
| `261223-0917` | [Vacancy feed API](../openspec/changes/261223-0917-vacancy-feed-api/proposal.md)                         |

## 8. Not in these changes

| Item                                                               | Where it goes                                                                                                                                               |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sign-in with Google and the table of the sessions                  | The sign-in change. Until then, all these endpoints answer `401`, and only the tests can use them. The developer first chooses the auth library (SEC-04.1). |
| The front app uses the endpoints                                   | A front change after the sign-in                                                                                                                            |
| Telegram, email digest and their settings (`notification_setting`) | MVP-11, MVP-12                                                                                                                                              |
| Tokens of the AI agents (`agent_token`)                            | MVP-14                                                                                                                                                      |
| Count of the links to the original vacancy (`redirect_click`)      | MVP-15                                                                                                                                                      |
| Check of closed vacancies with a status                            | A later change of the scraper (`docs/scraper-architecture.md` §6.3)                                                                                         |
| Automatic check that a site key still works                        | A later change (section 4.1, the risk)                                                                                                                      |
