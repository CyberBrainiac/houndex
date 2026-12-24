# Design — 261223-1518 Check of the whole search flow

## 1. Decisions

| ID  | Decision                                                                                                                                       | Reason                                                                                                                                          |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| FL1 | The test runs the API and the worker in one test process, on the test database and with the real pg-boss. Only `SAFE_FETCH` is a fake.         | The connections between the parts are the risk: the queue names, the job data, the transactions and the SQL. A fake of one of them hides a bug. |
| FL2 | The fake `SAFE_FETCH` gives the fixtures of the DOU and Djinni adapters. NEW `sitePages()` replaces their dates with dates of the last 2 days. | The feed shows only vacancies of the last 14 days, so a fixture with its old dates gives an empty feed.                                         |
| FL3 | The test waits for the end of the search with `GET /search-progress`, at most 20 seconds.                                                      | The front app waits in the same way. The test then also checks the change `261223-1516`.                                                        |
| FL4 | The check in the browser with the real sites is by hand.                                                                                       | A test in CI must not send requests to the sites, and the pages of the sites change each day.                                                   |
| FL5 | The diagram of section 2 goes to `docs/user-data-architecture.md` §4 as "First search of a new search request".                                | The document has the save and the feed as 2 separate parts now.                                                                                 |

## 2. Whole flow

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

When each site query is fresh, the API sends no job, and the feed has the saved vacancies at once.

## 3. Steps of the README

1. Set the same `DEV_ADMIN_TOKEN` in `apps/back/.env` and `apps/front/.env.local`. Set `SCRAPER_SAVE_PAGES=true` in `apps/back/.env`.
2. Apply the migrations and the seed: `pnpm --filter back db:deploy`, then `pnpm --filter back db:seed`.
3. Start `pnpm dev`, and in a second terminal `pnpm --filter back dev:worker`.
4. Open `http://localhost:3001/sign-in` and click `Continue as the developer`.
5. Create a search request with one keyword, for example `nestjs`, and click `Open vacancies`.
6. Wait until the progress goes away. The feed has the vacancies.
7. Delete the search request and create it again. The feed has the vacancies at once, and the worker log has no new run.

| Problem                                         | Place to look                                                                                                                                       |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| After the button, the sign-in page opens again. | The tokens of the 2 env files are not equal, or the back app runs without `NODE_ENV=development`.                                                   |
| The progress of all sites stays at 0.           | The worker does not run (step 3), or a cycle runs now: `/admin/scrape-status`.                                                                      |
| `The last search on <site> did not work.`       | `/admin/scrape-status` for the kind of the error. The worker log. The last file in `apps/back/scraped-pages/<site>/`.                               |
| The search is done, and the feed is empty.      | The pages in `apps/back/scraped-pages/`: a vacancy older than 14 days does not show. The excluded words and the minimum salary also hide vacancies. |
| A vacancy has wrong data.                       | The saved page of its site, and the adapter in `apps/back/src/scrape/sites/<site>/`.                                                                |
