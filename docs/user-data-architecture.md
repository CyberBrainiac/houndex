# User data architecture

This page describes the data of a customer: the account, the search requests, the vacancy statuses and the feed. It also describes the catalog of the site filters. It holds the tables, the decisions, the data flow and the endpoints. It covers the back app part of MVP-07, MVP-09 and MVP-10 of the business requirements document "Houndex MVP" (Google Drive).

The OpenSpec changes (section 6) hold the requirements, all columns and the code contracts. This page holds no code. When a spec and this page differ, the spec is correct: update this page.

Status: approved on 2026-12-23. Built: all changes of section 6.

## 1. Tables

New tables:

| Table                       | Content                                                                                                                     | Change                       |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| `app_user`                  | The customer: email, name, roles.                                                                                           | `261223-0911`                |
| `user_identity`             | The Google account of a customer. (`provider`, `provider_user_id`) is unique.                                               | `261223-0911`                |
| `site_filter_catalog`       | The filters of a site as JSON, one row for each version. (`site`, `version`) is unique.                                     | `261223-0912`                |
| `search_request`            | The search request: keywords, excluded words, minimum salary in USD, chosen site filters.                                   | `261223-0914`                |
| `search_request_site_query` | The link between a search request and a site query, with the site keys of that time. `ended_at` is null for an active link. | `261223-0914`                |
| `currency_rate`             | The USD value of 1 unit of `USD`, `EUR` and `UAH`.                                                                          | `261223-0915`, `261223-1521` |
| `user_vacancy`              | The current status of a vacancy for a customer.                                                                             | `261223-0916`                |
| `user_vacancy_event`        | Each change of a status.                                                                                                    | `261223-0916`                |

Existing tables: `site_query`, `posting_match`, `vacancy_posting` and `vacancy` ([`scraper-architecture.md`](scraper-architecture.md) §6.1).

## 2. Schemas

Account and search:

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

Notification settings and email digests:

```mermaid
erDiagram
  app_user ||--o| notification_setting : "sets"
  app_user ||--o{ email_digest : "gets"

  notification_setting {
    uuid user_id PK, FK
    timestamptz email_digest_since "null: the digest is off"
    enum email_stop_reason "bounced, complained, suppressed"
    timestamptz updated_at
  }
  email_digest {
    uuid id PK
    uuid user_id FK "unique with day"
    date day
    enum status "pending, sent, failed"
    timestamptz found_until
    json message "only for pending"
    varchar error_kind
    timestamptz created_at
    timestamptz sent_at
  }
```

Vacancy and status:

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

Tables with no foreign key:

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
    varchar source
  }
```

## 3. Decisions

| Decision                                                                                                                                                                                                | Reason                                                  |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| The ID of a customer is a UUID. The other tables have integer IDs.                                                                                                                                      | The session has a text ID, and nobody can guess a UUID. |
| The sign-in accounts are in `user_identity`, apart from `app_user`.                                                                                                                                     | The email can change, the ID of the provider does not.  |
| A search request connects to a vacancy through `site_query` and `posting_match`. It has no direct link.                                                                                                 | The scraper writes this data already.                   |
| The excluded words and the minimum salary apply only in the feed.                                                                                                                                       | Customers with the same keyword share one site query.   |
| The minimum salary of a search request hides a vacancy only when its highest known salary is lower. The filter `minSalary` of the feed shows only vacancies with a known salary (change `261224-1240`). | Many vacancies give no salary.                          |
| An edit of a search request ends the old links and adds new ones. No link is deleted.                                                                                                                   | The links are the history of the search.                |
| The link stores the site keys as JSON (`site_params`). No search reads them.                                                                                                                            | They are a record for statistics.                       |
| A deleted search request stays with `deleted_at`.                                                                                                                                                       | A vacancy still shows which search found it.            |
| Each filter has a stable name (`name`, `value`) and a site key (`param`, `siteValue`). Search requests store only the stable name.                                                                      | A new key of a site changes only the catalog.           |
| A change of the catalog adds a version. No version changes.                                                                                                                                             | The catalog has a full history and needs no migration.  |
| The catalog is checked at each write and each read. A wrong row falls back to the version before it.                                                                                                    | One wrong row does not stop the scraper.                |
| A filter that the site removed stays in the catalog with `retired: true`. The scraper sends no key for it.                                                                                              | A stored choice always has a meaning.                   |
| The status `new` is not stored. It means that `user_vacancy` has no row.                                                                                                                                | The table holds only the actions of the customers.      |
| The feed is a query on read. No table holds it.                                                                                                                                                         | The feed is never out of date.                          |
| A customer can open a vacancy only when it has their status or their search found it. An ended link counts for the vacancies that it found before its end. Else the answer is `404`.                    | Nobody can read all vacancies by their IDs (SEC-01.1).  |
| One posting of a vacancy, the main posting, gives its text, salary and date: active first, then with a salary, then the latest.                                                                         | 2 sites can show different data for one vacancy.        |
| The feed compares the salary for a month in USD. A job reads the rates of the National Bank of Ukraine each day at 09:00.                                                                               | The sites use UAH, USD and EUR.                         |
| The deletion of an account deletes all its data with `ON DELETE CASCADE`. The shared tables have no customer ID.                                                                                        | One statement deletes everything.                       |

**Limits:** 2 search requests for a customer. A search request has 1–10 keywords, 0–20 excluded words and 0–30 site filters.

**Statuses:** `new`, `viewed`, `applied`, `hr_interview`, `test_task`, `tech_interview`, `c_level_interview`, `offer`, `rejected`, `not_interested`.

**Known limits:**

- Djinni ignores an unknown key and gives all vacancies, so a renamed key gives no error.
- After the first deploy, a salary in UAH or EUR is not known until the first run of the rate job at 09:00: the minimum salary of a search request does not hide the vacancy, and the filter `minSalary` does.

## 4. Data flow

### 4.1 Change of a site key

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

A wrong catalog gives `400`. An old `baseVersion` gives `409`.

### 4.2 Save of a search request

```mermaid
flowchart TD
  S(["Customer saves: react, qa<br/>Djinni filter: 2 years"]) --> A["check the limits and the filters"]
  A --> B["split into 6 site queries<br/>3 sites x 2 keywords"]
  B --> C["use the existing rows of site_query<br/>add the missing rows"]
  C --> D["save search_request<br/>and 6 links with the site keys"]
  D --> E["ask the worker to scrape<br/>the site queries that are new"]
  E --> R(["Done"])
```

### 4.3 First search of a new search request

```mermaid
sequenceDiagram
  participant F as Front app
  participant A as Back app (API)
  participant Q as Queue (pg-boss)
  participant W as Worker
  participant S as Site
  participant D as Database
  F->>A: POST /search-requests
  A->>D: save the search request and its links
  A->>Q: a query job for each site query<br/>that is not fresh (16 hours)
  A-->>F: 201 Created
  W->>Q: take the job
  W->>S: request the pages
  S-->>W: HTML, XML or JSON
  W->>D: save the vacancies and last_scraped_at
  loop each 3 seconds while a site is searching
    F->>A: GET /search-progress
    A-->>F: the state of each site
  end
  F->>A: GET /vacancies
  A->>D: read the fresh vacancies of the links
  A-->>F: the feed
```

When each site query is fresh, the API sends no job, and the feed has the saved vacancies at once. The database test `apps/back/test/search-flow.db-spec.ts` checks this flow with the API, the queue and the worker together (change `261223-1518`).

### 4.4 Feed

```mermaid
flowchart LR
  A["search requests<br/>of the customer"] --> B["active links"]
  B --> C["site queries"]
  C --> D["found postings"]
  D --> E["only active, fresh,<br/>no excluded word,<br/>salary is enough"]
  E --> F["one card for<br/>each vacancy"]
  F --> G["add the status"]
```

## 5. API

All endpoints need a session, except the unsubscribe endpoint and the webhook. The `/admin` endpoints need the role `admin`. A missing object and an object of another customer give `404`.

| Endpoint                          | What it does                                                                                              | Change        |
| --------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------- |
| `GET /me`                         | The account of the customer                                                                               | `261223-0911` |
| `DELETE /me`                      | Deletes the account and all its data                                                                      | `261223-0911` |
| `GET /site-filters`               | The filters of each site for the form                                                                     | `261223-0912` |
| `GET /admin/site-filters/:site`   | All versions of the filters of a site (admin)                                                             | `261223-0912` |
| `POST /admin/site-filters/:site`  | Saves a new version (admin)                                                                               | `261223-0912` |
| `GET /search-requests`            | The search requests of the customer                                                                       | `261223-0914` |
| `POST /search-requests`           | Makes a search request, 2 at most                                                                         | `261223-0914` |
| `GET /search-requests/:id`        | One search request                                                                                        | `261223-0914` |
| `PUT /search-requests/:id`        | Changes it                                                                                                | `261223-0914` |
| `DELETE /search-requests/:id`     | Deletes it and keeps its history                                                                          | `261223-0914` |
| `GET /search-progress`            | The state of the search on each site: `searching`, `done` or `failed`                                     | `261223-1516` |
| `PUT /vacancies/:id/status`       | Sets the status of a vacancy                                                                              | `261223-0916` |
| `GET /vacancies`                  | The feed. Filters: `status`, `minSalary`, `keyword`, `searchRequestId`                                    | `261223-0917` |
| `GET /vacancies/:id`              | All data of a vacancy and `foundBy`                                                                       | `261223-0917` |
| `GET /applications`               | The vacancies with a status from `applied` to `rejected`                                                  | `261223-0917` |
| `GET /notification-settings`      | The choices of the customer for the digest                                                                | `261226-1414` |
| `PUT /notification-settings`      | Turns the email digest on or off                                                                          | `261226-1414` |
| `POST /email-digests/unsubscribe` | Turns the email digest off with the token of the email. It needs no session                               | `261226-1416` |
| `POST /webhooks/resend`           | Resend calls it: a returned email or a complaint turns the digest off. The right comes from the signature | `261226-1417` |

## 6. Changes

```mermaid
flowchart LR
  A["0911<br/>account"] --> D["0914<br/>search requests"]
  B["0912<br/>filter catalog"] --> C["0913<br/>filters in the scraper"]
  C --> D
  D --> F["0916<br/>statuses"]
  F --> G["0917<br/>feed"]
  E["0915<br/>currency rates"] --> G
```

| Change        | Title                                                                                                            |
| ------------- | ---------------------------------------------------------------------------------------------------------------- |
| `261223-0911` | [User account tables and API](../openspec/changes/archive/261223-0911-user-account/proposal.md)                  |
| `261223-0912` | [Site filter catalog](../openspec/changes/archive/261223-0912-site-filter-catalog/proposal.md)                   |
| `261223-0913` | [Site filters in the scraper requests](../openspec/changes/archive/261223-0913-site-filter-requests/proposal.md) |
| `261223-0914` | [Search request tables and API](../openspec/changes/archive/261223-0914-search-request-api/proposal.md)          |
| `261223-0915` | [Currency rates for the salary filter](../openspec/changes/archive/261223-0915-currency-rates/proposal.md)       |
| `261223-0916` | [Vacancy status tables and API](../openspec/changes/archive/261223-0916-vacancy-status-api/proposal.md)          |
| `261223-0917` | [Vacancy feed API](../openspec/changes/archive/261223-0917-vacancy-feed-api/proposal.md)                         |

## 7. Not in these changes

| Item                                                                                                                                                                                                                                                                                                    | Where                                                                      |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Sign-in, the session table and the auth library (SEC-04.1): approved in [`auth-architecture.md`](auth-architecture.md), not built yet. Until then, all endpoints of section 5 answer `401`. In development, the session of the developer opens all endpoints (changes `261223-1259` and `261223-1514`). | The sign-in change                                                         |
| Tokens of the AI agents (`agent_token`)                                                                                                                                                                                                                                                                 | MVP-14                                                                     |
| Count of the links to the original vacancy (`redirect_click`)                                                                                                                                                                                                                                           | MVP-15                                                                     |
| Closing check of the vacancies with a status                                                                                                                                                                                                                                                            | A later change ([`scraper-architecture.md`](scraper-architecture.md) §6.3) |
| Check that a site key still works                                                                                                                                                                                                                                                                       | A later change                                                             |
