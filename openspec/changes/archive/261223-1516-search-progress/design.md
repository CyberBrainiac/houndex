# Design — 261223-1516 Search progress on the feed

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                       | Reason                                                                                                                                                              |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PG1 | `GET /search-progress` returns one item for each enabled site with an active search request link of the session user: `{ site, state, queriesDone, queriesTotal }`. The order is the order of `SCRAPER_SITES`. | The feed must know when to load again. The saved search requests have no such data, and a separate endpoint is short enough to call each 3 seconds.                 |
| PG2 | `state` is `done`, `searching` or `failed` (section 2).                                                                                                                                                        | The customer needs only: wait, read, or wait for the next search. The details are for the admin in `GET /admin/scrape-status`.                                      |
| PG3 | A site query is fresh when `last_scraped_at` is less than 16 hours old. NEW `isFreshSiteQuery()` has this rule, and `SearchRequestService` uses it for the query jobs too (change `261223-0914`, SA11).        | One rule decides "search again" and "show done". 16 hours is the longest time between two cycles, so a fresh site query has the data of the last cycle.             |
| PG4 | The service reads the open jobs first, and the site queries second.                                                                                                                                            | A search can end between the two reads. In this order, the result is then `searching` or `done`, and never a false `failed`.                                        |
| PG5 | An open job of any customer in the queue of the site counts as `searching`.                                                                                                                                    | `QueueSender.hasOpenJobs()` exists, and a site has one queue. A job of another customer ends in seconds or minutes, and the next call then gives the correct state. |
| PG6 | The feed sends the request when it opens. It sends it again each 3 seconds while a site is `searching`, and only while the browser tab shows.                                                                  | A search of one keyword takes 1 to 30 seconds. The limit is 100 requests in 60 seconds, and the feed sends 20.                                                      |
| PG7 | The feed loads the vacancies again when the number of the done searches grows, and when the last search ends.                                                                                                  | The vacancies show in steps. A request with no new data is not necessary.                                                                                           |
| PG8 | A `failed` site gets one line with the time of the next search. The customer cannot start the search again.                                                                                                    | After a block, the scraper must not send more requests to the site (`docs/scraper-architecture.md` §8).                                                             |
| PG9 | An error of `GET /search-progress` shows nothing on the page.                                                                                                                                                  | The feed is complete with no progress. The API layer writes the error to the log.                                                                                   |

## 2. State of a site

```mermaid
flowchart TD
  S(["one site"]) --> A{"each site query is fresh?"}
  A -- "yes" --> D(["done"])
  A -- "no" --> B{"queue of the site has an open job?"}
  B -- "yes" --> R(["searching"])
  B -- "no" --> F(["failed"])
```

`queriesDone` counts the fresh site queries. `queriesTotal` counts all site queries of the active links, each one time.

## 3. Types in `@repo/shared`

```ts
export type SearchState = 'searching' | 'done' | 'failed';

export interface SiteSearchProgress {
  site: string;
  state: SearchState;
  queriesDone: number;
  queriesTotal: number;
}
```

## 4. Accepted limits

- A query job waits while a cycle runs on the same site. The site then stays `searching` until the end of the cycle.
- A search can end between the first request of the feed and the first request of the progress. The feed then shows the new vacancies at its next load.
- With a stopped worker, the jobs wait and the site stays `searching`. The README step "Check the search flow" tells how to see it (change `261223-1518`).
