# Design — 261223-0914 Search request tables and API

## 1. Decisions

| ID   | Decision                                                                                                                                                                                                                                                                                                                                                              | Reason                                                                                                                                                                   |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| SA1  | NEW table `search_request` with `keywords`, `exclude_words`, `min_salary_usd` and `site_filters`. The excluded words and the minimum salary stay here and never go to a site query.                                                                                                                                                                                   | They apply to the feed of one customer. So two customers with another salary still share one site query (MVP-13).                                                        |
| SA2  | `site_filters` is a JSON list of `{ site, name, value }` with the stable names of the site filter catalog (change `261223-0912`, SF3). A save checks it against the active catalog.                                                                                                                                                                                   | The keys of the sites stay in one place. A change of a site key does not touch this table.                                                                               |
| SA3  | `DELETE` sets `deleted_at`. Each endpoint treats such a row as missing. The deletion of the account deletes the row.                                                                                                                                                                                                                                                  | The customer still sees which search request found a vacancy with a status.                                                                                              |
| SA4  | NEW table `search_request_site_query`. One row links one search request to one site query, from `created_at` to `ended_at`. An active link has `ended_at` null. An edit ends the links that it does not need and makes the new ones. It never changes or deletes a link.                                                                                              | A site query never changes its keyword or filters. So the ended links are the full history of a search request, also after an edit.                                      |
| SA5  | `site_params` of the link is a JSON list of `{ param, value }`: the site keys at the time of the link. No code reads it for a search.                                                                                                                                                                                                                                 | This is the record for the statistics. In `search_request`, the next edit would overwrite it.                                                                            |
| SA6  | A partial unique index on (`search_request_id`, `site_query_id`) `WHERE ended_at IS NULL`.                                                                                                                                                                                                                                                                            | One active link for each pair, and any number of ended links. Prisma does not write a partial index: `migration.sql` adds it by hand.                                    |
| SA7  | The response type `SearchRequest` and the limits `SEARCH_REQUEST_LIMITS` are in `@repo/shared` (§3).                                                                                                                                                                                                                                                                  | The front app checks the same limits in its form. This is the reason for a value in the package (`openspec/project.md` §3).                                              |
| SA8  | The service locks the `app_user` row (`SELECT … FOR UPDATE`) and counts the search requests in the same transaction. The third one gives `400 Bad Request` with the error code `BAD_REQUEST` and the limit text of the front app. A session with no `app_user` row gives `401 Unauthorized`, as in change `261223-0911` (UA7). `PUT` and `DELETE` take the same lock. | Two parallel requests cannot pass the limit. The front app expects this code. A change and a deletion at the same time leave no active link on a deleted search request. |
| SA9  | `PUT` replaces all fields. A missing `siteFilters` is an empty list.                                                                                                                                                                                                                                                                                                  | The form of the front app sends all fields. It has no site filters yet.                                                                                                  |
| SA10 | `ACTIVE` of `SiteQueryService` becomes: `pinned`, or one or more links with `ended_at` null. `findActive()` and `listActive()` use it.                                                                                                                                                                                                                                | Change `261217-1324` (SQ6) left this rule for the search requests. A site query that no customer needs stops.                                                            |
| SA11 | After the commit, the service calls `requestNewQuery()` for each new link whose site query has no `last_scraped_at`, or one older than 16 hours. A failed send is only logged.                                                                                                                                                                                        | 16 hours is the longest time between two cycles (18:00 to 10:00). An older time means that the site query was not active. The next cycle runs it when the send failed.   |
| SA12 | NEW `ScrapeRequestModule` in `apps/back/src/scrape/` has the send-only queue and `ScrapeRequestService`, and exports both. `AppModule` and `SearchRequestModule` import it. `AppModule` has its own queue no more.                                                                                                                                                    | A feature module cannot inject a provider of `AppModule`. Two send-only queues need two connection pools.                                                                |

## 2. Tables

`search_request`:

| Column                     | Type                      | Rule                                                            |
| -------------------------- | ------------------------- | --------------------------------------------------------------- |
| `id`                       | `integer`, auto increment | Primary key                                                     |
| `user_id`                  | `uuid`                    | Not null, foreign key to `app_user`, `ON DELETE CASCADE`, index |
| `keywords`                 | `varchar(60)[]`           | Not null, 1–10, as the customer wrote them                      |
| `exclude_words`            | `varchar(60)[]`           | Not null, default `{}`, 0–20                                    |
| `min_salary_usd`           | `integer`                 | Null or 1–1000000                                               |
| `site_filters`             | `jsonb`                   | Not null, default `[]`                                          |
| `created_at`, `updated_at` | `timestamptz`             | Not null                                                        |
| `deleted_at`               | `timestamptz`             | Null for a search request in use                                |

`search_request_site_query`:

| Column              | Type                      | Rule                                              |
| ------------------- | ------------------------- | ------------------------------------------------- |
| `id`                | `integer`, auto increment | Primary key                                       |
| `search_request_id` | `integer`                 | Not null, foreign key, `ON DELETE CASCADE`, index |
| `site_query_id`     | `integer`                 | Not null, foreign key, index                      |
| `site_params`       | `jsonb`                   | Not null, default `[]`                            |
| `created_at`        | `timestamptz`             | Not null, default `now()`                         |
| `ended_at`          | `timestamptz`             | Null for an active link                           |

## 3. Shapes

```ts
// packages/shared/src/search-request.ts
export const SEARCH_REQUEST_LIMITS = {
  requests: 2, keywords: 10, excludeWords: 20, entryLength: 60,
  minSalaryUsd: 1_000_000, siteFilters: 30,
} as const;

export interface SearchSiteFilter { site: string; name: string; value: string }

export interface SearchRequest {
  id: number;
  keywords: string[];
  excludeWords: string[];
  minSalaryUsd: number | null;
  siteFilters: SearchSiteFilter[];
}
```

The body of `POST` and `PUT` has the same fields with no `id`.

Checks of the body: the limits of §2, no control character, and no unknown field. `minSalaryUsd` can be null, but it cannot be absent. Before the checks, the DTO trims each entry, collapses its spaces and removes a repeated entry, with no difference between upper and lower case. A keyword that is over 60 characters in lower case is also wrong, because a site query has the keyword in lower case. Checks of `siteFilters`:

- The active catalog of the site has the filter and the option, and they are not retired. This is also true for a filter that the search request has already: the form does not show a retired filter.
- A filter with `multiple: false` has one value at most.
- A site has 10 filters at most (change `261217-1324`, SQ4).

The same filter two times counts as one filter. The message of a wrong filter has its position in the list and never its text (SEC-03.10).

A wrong value gives `400 Bad Request` with the error code `VALIDATION_FAILED`.

## 4. Save of a search request

`splitSearchRequest(input)` is a pure function. It gives one site query draft for each pair of site and keyword, with the filters of this site. 2 keywords and 3 sites give 6 drafts. A disabled site also gets its drafts, so it needs no new save when it comes back.

```mermaid
flowchart TD
  S(["POST or PUT /search-requests"]) --> A["check the body and the site filters"]
  A --> B[["splitSearchRequest(input)"]]
  B --> C[["findOrCreate(draft) for each draft"]]
  C --> D["start the transaction<br/>lock the app_user row"]
  D --> Q{"limit passed or row missing?"}
  Q -- "yes" --> X(["400, 401 or 404"])
  Q -- "no" --> E["save the search_request row"]
  E --> F["end the old links<br/>add the new links with site_params"]
  F --> G["commit"]
  G --> H[["requestNewQuery() for the new links (SA11)"]]
  H --> R(["200 or 201"])
```

The service also checks the limit and the row before `findOrCreate()`, so a refused request makes no `site_query` row. The check in the transaction is the guard for parallel requests. `findOrCreate()` runs before the transaction, because it is safe to repeat and a site query with no link is not active.
