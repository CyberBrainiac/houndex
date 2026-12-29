# Scraper architecture

This page explains how the vacancy scrapers work: the parts, the data flow, the decisions and the rules that connect the scrapers to the rest of the back app. Read it to understand the topic before you read or write a spec. It covers MVP-02, MVP-03, MVP-04 and MVP-13 of the business requirements document "Houndex MVP" (Google Drive).

The OpenSpec changes hold the requirements, the table schemas and the code contracts. This page holds no code. When a spec and this page differ, the spec is correct: update this page.

Status: architecture decided on 2026-12-17. Built, except the closing check and the future work (section 13). The research behind the decisions (the site checks, the tool and queue comparison, the test run from the server on 2026-12-15) is in the git history of this file, commit `66db33e`.

## 1. Terms

| Term              | Meaning                                                                                                                                                  |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Search request    | A saved request of a user (MVP-07, change `261223-0914`): keywords, filters, exclusion words, minimum salary.                                            |
| Site query        | One site, one normalized keyword and the sorted filters of that site. Equal site queries of different users are stored and scraped once (MVP-13).        |
| Adapter           | The code of one site: request build, response parse, card schema, conversion to the common vacancy shape.                                                |
| Cycle             | One scheduled scrape of all enabled sites (10:00 and 18:00, Kyiv time).                                                                                  |
| Site job          | The queue job that scrapes all active site queries of one site in one cycle, one after another.                                                          |
| Run               | One attempt of a site job: one `scrape_run` row with its progress and totals.                                                                            |
| Posting           | A vacancy on one site (`vacancy_posting`). Its key is (`site`, `externalId`).                                                                            |
| Canonical vacancy | The vacancy after cross-site deduplication (`vacancy`). It has one or more postings ("also published on").                                               |
| Dedup key         | The normalized key that finds the canonical vacancy of a new posting (section 7).                                                                        |
| Fresh vacancy     | A vacancy updated or published in the last 14 days (MVP-04). For Happy Monday, only the publication counts (section 6.3). Freshness is computed on read. |
| Stale run         | A run with the status `running` that stopped sending signs of life (section 5.4).                                                                        |
| Snapshot          | A saved response of a site for debugging (`scrape_snapshot`).                                                                                            |

## 2. Scope and rules

**MVP sites:** Djinni, DOU, Happy Monday.

**Not in the MVP:** Work.ua and Robota.ua. They send a Cloudflare challenge (`403`, `cf-mitigated: challenge`) to the server IP, on the site and on `api.robota.ua`. They can come back only through a legal way: an official API, a partner feed, or a written permission and an allowlist of the server IP.

**Project rules for scraping:**

- Never bypass an anti-bot check: no browser to pass a challenge, no challenge solving, no change of `User-Agent` to pass a block. A response that needs any of these is a block (section 8).
- Use one honest `User-Agent`: `HoundexBot/<version> (+<bot page URL>)`. The bot page gives the contact of the developer.
- Scrape only by the site queries of the users. The Happy Monday feed is the only exception: it is made for aggregators.
- Each vacancy links to its original page (`url`). Happy Monday requires this.
- DOU: the scraper reads the public RSS feeds with no consent request. The DOU rules (p. 2.5) forbid automated collection with no consent, and the developer accepts this risk. When DOU asks to stop, turn off the DOU adapter at once and delete the DOU vacancies:
  1. Remove `dou` from `SCRAPER_SITES` and restart the worker.
  2. In the worker container, run `node dist/vacancy/delete-site-data.cli.js dou`. In one transaction, it deletes the DOU postings and their matches, the vacancies with no posting left with their user statuses, and the DOU snapshots, and logs the counts. The site queries stay.
- No hard limit on the number of requests to a site. Soft pacing controls the load (section 5.2).

## 3. Main decisions

| Decision                                                                             | Reason                                                                                                                                                |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Plain HTTP requests through `safeFetch()`, parse with cheerio (HTML and RSS) and zod | The three sites give the data with no JavaScript. `safeFetch()` already has the security checks (SEC-08).                                             |
| No Playwright, no Crawlee                                                            | A browser is mostly needed to pass anti-bot checks. Crawlee repeats the queue, the retries and the limits that we have.                               |
| No Elasticsearch                                                                     | Deduplication uses a key with an index in PostgreSQL. The feed finds the vacancies by the match rows of the site queries, so it needs no text search. |
| pg-boss as the job queue                                                             | It runs in the same PostgreSQL, needs no Redis, and has cron with a time zone, retries, singleton jobs and a dead-letter queue.                       |
| One worker process, separate from the API                                            | `HostLimiter` keeps the rate in process memory, so two processes double the rate. An API restart does not stop a scrape.                              |
| One job for each site in a cycle                                                     | All requests to a site come from one place, so the rate is easy to keep, and a block stops the whole site at once.                                    |
| A checkpoint for each site query                                                     | A failure or a restart loses only the current site query.                                                                                             |
| The scraper only writes data                                                         | A separate digest job sends the notifications on its own schedule (MVP-11, MVP-12).                                                                   |
| "Closed" only from the vacancy page                                                  | A vacancy can be missing from a result page for other reasons (it moved deeper, the site did not answer).                                             |
| Freshness is computed on read                                                        | No job writes a "hidden" flag, so the flag can never be out of date.                                                                                  |
| Two vacancy tables (`vacancy_posting`, `vacancy`)                                    | A wrong merge can be fixed by a change of the link, with no loss of site data.                                                                        |
| Snapshots in PostgreSQL                                                              | One store for all data. A snapshot is also a ready test fixture.                                                                                      |
| Worker logs through the Docker `journald` log driver                                 | The log history stays after a deploy, with no log code and no volume.                                                                                 |

## 4. Sites

| Site         | Source                                                                                                                     | Adapter mode | Rate                                                       |
| ------------ | -------------------------------------------------------------------------------------------------------------------------- | ------------ | ---------------------------------------------------------- |
| Djinni       | HTML search page `/jobs/?all_keywords=<keyword>&search_type=basic-search&page=<n>`, one JSON-LD `JobPosting` for each card | `search`     | 3 s between requests                                       |
| DOU          | RSS search `/vacancies/feeds/?search=<keyword>`                                                                            | `search`     | 3 s between requests                                       |
| Happy Monday | Official feed `/jobs-feed.json`, category list `/jobs-feed-categories.json`                                                | `feed`       | 30 requests per minute for each IP: 2.5 s between requests |

**Djinni.** The JSON-LD `JobPosting` gives `identifier` (the vacancy ID), `title`, `hiringOrganization.name`, `url`, `datePosted`, `validThrough`, `jobLocationType`, `experienceRequirements.monthsOfExperience` and the full `description`.

- Each request has the header `accept-language: uk`: Djinni chooses the language of the site from it. The Ukrainian version shows the vacancies of both languages. The English version, which Djinni gives with no header, hides the vacancies with a Ukrainian text (change `261229-1506`).
- The search uses the fields of the search box of the site: `all_keywords` takes any keyword (`primary_keyword` takes only the fixed category list of Djinni). A page has 15 cards, newest first.
- The page has no `<link rel="next">`. The next page is the page after the current one when a link of the pagination (`ul.pagination`) goes to it; on the last page, the next item of the pagination is disabled. A page after the last one redirects (`302`) to `/jobs/`. An empty search has no JSON-LD and the text `Немає вакансій за обраними фільтрами` (`No jobs found` in English).
- `datePosted` has no time zone: read it as Kyiv time (`parseKyivDateTime()`). It is the time of the last update of the vacancy, the same as "updated" on the card.
- `baseSalary` is there only when the vacancy has an exact salary. Other cards show only a salary level (`$` to `$$$$`) in the HTML: the adapter does not read it, because it is not a range and the HTML changes more often than the JSON.
- `jobLocation` is one place or a list of places; `addressLocality` is a list of cities (often empty). The names are in Ukrainian (`Київ`), the same as on DOU.
- An anonymous vacancy has no company.
- The filters of a site query go to the URL before `page`, with the site keys of the active site filter catalog (changes `261223-0912`, `261223-0913`). Djinni ignores an unknown filter key or value and returns all vacancies of the keyword.
- `robots.txt` allows `/jobs`.

**DOU.** Each RSS item gives the full text and an exact `pubDate` with the time zone. The title has the form `<title> в <company>, <salary>, <cities>`; the salary is there only when the vacancy gives it. The title is escaped HTML text (`R&amp;D`, `до&nbsp;$5500`). The last word `в` that is not before a lowercase letter separates the position from the company (a position and a company name can also have `в`), and the part `віддалено` marks a remote vacancy.

- A part of the title after the company is a place when it is `за кордоном`, or when it starts with an uppercase Cyrillic letter and has no digit and no Latin letter: `Київ`, `Варшава (Польща)`. `Україна` and `Ukraine` are ignored. Another part directly after the company belongs to its name: `Svitla Systems, Inc.` (change `261229-1511`).

- The RSS takes a free search text with `search=`, the same as the search box of the site. The RSS has no pages: it gives about 25 latest vacancies of a search (section 12).
- The `externalId` is the vacancy number of the link (`/companies/<slug>/vacancies/<number>/`), and the `url` is the link with no query string (the RSS link ends with `?utm_source=jobsrss`, a "hot" link with `?from=list_hot`).
- The filters of a site query go to the URL after `search`, with the site keys of the active site filter catalog (changes `261223-0912`, `261223-0913`).
- Cloudflare is in front of the site, but it sends no challenge to the server.

**Happy Monday.** The feed parameters are `category` (a slug from the category list), `since`, `page` and `per_page` (100 or less). The group "IT-розробка" has 24 categories.

- The feed has no keyword search. Each run requests the group `it` (`category=it`, 100 jobs on a page): the feed gives the jobs of all its categories, and each job also has the category `it`. The system finds the keyword matches locally, in the title and the categories (without `it`).
- A cycle run reads the whole feed (about 240 jobs on 3 pages), with `since` = 14 days ago. A run of one new site query reads only the changes: `since` is the start of the last done run minus 10 minutes (change `261229-1507`).
- The feed has the order of `updated_at`, the latest first. The site renews `updated_at` of almost all jobs each day at about 14:15 to 14:45 Kyiv time, with no change of the text. So a new job can be on page 2 or 3, and an empty answer with `since` is normal in the morning. The adapter gives no update date, so the age of a job counts from `published_at` (change `261229-1508`); `raw` keeps `updated_at`.
- The feed has no next-page field: a next page exists while `page × per_page < total`.
- `salary` is an object `{ type, currency, min, max }` with string values, and many vacancies have none.
- `cities` can be empty and can hold cities outside Ukraine.
- The feed gives the titles and the names as escaped HTML text (`R&amp;D`): the adapter makes plain text of them (change `261229-1511`).
- Over the limit, the feed answers `429` with `Retry-After: 60`. The response has `cache-control: public, max-age=300`.

## 5. Architecture

### 5.1 Parts

- **Site registry and adapters.** One adapter for each site. The `.env` variable `SCRAPER_SITES` only enables sites (for example `djinni,dou,happymonday`). The hosts and the limits stay in code, because SEC-08.1 needs the host list in one file. At start, the app checks that each enabled site has an adapter.
- **Site queries.** A search request is split into site queries. The adapter gets a site query, never a user.
- **Scrape engine.** The code that all sites share: the page loop, the request through `safeFetch()`, the response classification, the parse, the card check, the stop rules, the vacancy page requests and the handoff to ingest.
- **Response classifier.** Tells what came back: data, empty result, block, page not found, temporary error or changed layout (section 8).
- **Retry policy.** One policy for all sites: which classes to retry, how many times, with which delay.
- **Ingest.** Normalization, the write by the posting key, deduplication, and the link between a posting and the site queries that found it.
- **Scheduler and queue.** pg-boss: the cycle schedule, one queue for each site, the job retries.
- **Run log.** Tables `scrape_cycle`, `scrape_run` and `scrape_run_query`: the progress, the checkpoints and the totals.
- **Alert port.** `ALERT_PORT.send(event)`. A job of the worker sends the events to the developer by email (section 9).

```mermaid
flowchart LR
  SCH["pg-boss cron<br/>10:00, 18:00 Kyiv"] --> CYC["cycle job"]
  DB[("PostgreSQL")] -- "active site queries" --> CYC
  CYC -- "one job for each<br/>enabled site" --> Q["queue of the site"]
  Q --> ENG["scrape engine"]
  ENG -- "RequestSpec" --> SF["safeFetch()<br/>HostLimiter"]
  SF -- "SafeResponse" --> ENG
  ENG --> AD["site adapter<br/>parse, schema, convert"]
  AD -- "PostingDraft" --> ING["ingest<br/>upsert, dedup"]
  ING --> DB
  ENG -- "block, layout change" --> AL["ALERT_PORT"]
  DB -- "new vacancies" --> NOT["digest job<br/>(own schedule)"]
```

### 5.2 Worker process

- **Separate entry point.** The worker uses the same NestJS code and the same Docker image as the API, with another start command: `apps/back/src/worker.ts` (`node --disable-proto=delete apps/back/dist/worker.js`). `WorkerModule` holds the one list of the job handlers, and `QueueService` (`apps/back/src/common/queue/`) runs their queues, retries and schedules with pg-boss (change `261217-1319`). Its network can be limited to the needed hosts (SEC-08.8).
- **One worker process in the MVP.** All jobs run in it. A job spends most of its time waiting for the site and for the interval of `HostLimiter`, so the jobs of all sites share one thread and about one core.
- **One request at a time inside a job.** The interval of the site sets the rate, so parallel requests to one site do not make a job faster.
- **Pacing.** `HostLimiter` keeps one request at a time for each host (`maxConcurrent: 1`) and an interval between requests (`minIntervalMs`). After `429` or `503`, the engine waits for `Retry-After` and lowers the rate of the site until the end of the cycle.
- **Graceful shutdown.** On `SIGTERM`, the worker takes no new jobs and waits up to 20 s for the active jobs (`QueueService`), then aborts their signal. The engine checks the abort signal between pages, finishes the current page, writes the checkpoint and ends the job as not finished. The queue retries it from the first site query that is not done.
- **Resources.** The server has 4 vCPU and 2 GB RAM (`docs/server-setup.md`). Memory is the tighter limit: each Node.js process uses about 100–300 MB. The parse of a page takes milliseconds, so the scrape uses less than 2% of a core (estimate).

### 5.3 Jobs and schedule

All jobs are pg-boss jobs in the worker process. The times are Kyiv time (`Europe/Kyiv`).

| Job                | When                                                                                                           | What it does                                                                                                                                                                                                                                                                                       | Settings                                                                                                                                                                               |
| ------------------ | -------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cycle job          | Cron `0 10,18 * * *`                                                                                           | Makes a `scrape_cycle` row for the start hour with a deadline 50 minutes later (for example 10:50), and adds one site job for each enabled site (`SCRAPER_SITES`).                                                                                                                                 | Queue `scrape-cycle`, `retryLimit: 2`, `retryDelay: 60`. A retry in the same hour reuses the cycle (unique `slot`)                                                                     |
| Site job           | Added by the cycle job                                                                                         | Does the active site queries of its site one after another. Skips the site queries that are already done in this cycle. The engine runs behind the port `SITE_QUERY_RUNNER`.                                                                                                                       | Queue `scrape-site-<site>`, policy `stately`, one job at a time. `singletonKey` `cycle-<cycleId>`. `retryLimit: 2`, `retryDelay: 120`, `expireInSeconds: 7200`, `heartbeatSeconds: 60` |
| New site query job | When a search request starts to use a site query that no run scraped in the last 16 hours                      | Scrapes this one site query at once, so the user does not wait for the next cycle. Skips a site query that a run did in the last 60 minutes.                                                                                                                                                       | Queue of its site, `singletonKey` `query-<siteQueryId>`: it waits while the site job runs. The API sends it with `ScrapeRequestService.requestNewQuery()`                              |
| Stale check        | Cron `*/5 * * * *`                                                                                             | Finds stale runs and sends `job.stale`: one event for each site in a cycle, or for each query run. It does not change a run.                                                                                                                                                                       | Queue `scrape-stale-check`, `retryLimit: 0` (`StaleCheckJob`, change `261217-1357`)                                                                                                    |
| Alert email        | Cron `*/5 * * * *`                                                                                             | Sends the new rows of `alert_event` in one email to the developer (section 9). It runs only with a value of `RESEND_API_KEY`, or in development.                                                                                                                                                   | Queue `alert-email`, `retryLimit: 0` (`AlertEmailJob`, change `261229-1509`)                                                                                                           |
| Daily maintenance  | Cron `0 3 * * *`                                                                                               | Deletes the snapshots older than 30 days, 500 rows in one statement (section 8.2). A later change adds the closing check (section 6.3).                                                                                                                                                            | Queue `scrape-maintenance`, `retryLimit: 1`, `retryDelay: 600` (`DailyMaintenanceJob`, change `261217-1358`)                                                                           |
| Currency rates     | Cron `0 9 * * *`, and the worker start when a rate is missing, older than 24 hours or not from the main source | Reads the UAH and EUR rates of the first good currency source of `CURRENCY_RATE_SOURCES` (`nbu`: `bank.gov.ua`, then `frankfurter`: `api.frankfurter.dev`). Writes their USD value and the source to `currency_rate` for the salary filter of the feed. When all sources fail, the old rates stay. | Queue `currency-rate`, `retryLimit: 3`, `retryDelay: 600` (`CurrencyRateJob`, changes `261223-0915` and `261223-1521` to `261223-1523`)                                                |
| Digest job         | Cron `0 19 * * *`                                                                                              | Sends the new vacancies of the day to each customer with the email digest on ([`mailer-architecture.md`](mailer-architecture.md) §3). Not a part of the scraper. The messages in Telegram come later (MVP-12).                                                                                     | Queue `email-digest`, `retryLimit: 4`, `retryDelay: 900`, `expireInSeconds: 1800` (`EmailDigestJob`, change `261226-1415`)                                                             |

**Manual cycle** (change `261223-1300`). The admin starts a cycle with `POST /admin/scrape-cycles`. The back app makes the `scrape_cycle` row and sends the site jobs itself, with the same code as the cycle job (`apps/back/src/scrape/scrape-cycle.ts`).

- The response is `202` with `cycleId` and `sites`. The endpoint of section 5.4 shows the progress.
- One scrape at a time: while the queue of an enabled site has an open job (`created`, `retry` or `active`, also a query job), the response is `409` with the code `SCRAPE_IN_PROGRESS`.
- The `slot` is the start of the minute. With the start of the hour, a second start in the same hour skips all site queries, because the cycle has done them.
- A scheduled cycle does not check for a manual cycle. Its site jobs wait in the queues of the sites.
- A customer cannot start a cycle. The new site queries of a customer get query jobs.

A site job in one cycle:

```mermaid
flowchart TD
  S(["Site job starts"]) --> A["start run<br/>status running"]
  A --> Q{"site query left<br/>that is not done?"}
  Q -- "yes" --> P["request and classify<br/>next result page"]
  Q -- "no" --> F(["End run: done"])
  P --> B{"block?"}
  B -- "yes" --> X(["End run: blocked<br/>alert site.blocked"])
  B -- "no" --> D["parse, check cards,<br/>ingest"]
  D --> R{"stop rule true?"}
  R -- "yes" --> C["write checkpoint<br/>queries_done + 1"]
  R -- "no" --> P
  C --> Q
```

**Stop rules of a site query** (any one stops it):

- No next page.
- The page has only vacancies older than 14 days. A paid DOU "hot" card does not count for this rule.
- After the first scrape: the whole page has only known vacancies with no change.
- The next-page URL repeats (loop guard against a parse bug).

The read of a feed stops only at the last page or at the loop guard: the order of the feed does not tell which vacancies are new (`feedStopReason()`, change `261229-1507`).

### 5.4 Run status and stale runs

pg-boss knows only the state of a whole job. The site job writes its own progress to `scrape_run` (one row for each run):

- At the start: `site`, `cycle_id`, `job_id`, `status` = `running`, `queries_total`, `started_at`.
- At the start of each site query: `current_query_id`.
- After each page: `pages`, `requests`, `found`, `new_count`, `heartbeat_at`. The engine gives the totals of the site query with `progress()` of the port `SITE_QUERY_RUNNER`. For a feed site, `found` and `new_count` of the run count only the vacancies of the feed; `scrape_run_query` has the matches of each site query (change `261229-1507`). The heartbeat is also written at least every 60 s.
- After each site query: a `scrape_run_query` row with the status `done` or `failed`, and `queries_done` + 1.
- At the end: `status` (`done`, `failed`, `blocked` or `interrupted`), `finished_at`, and on an error `error_kind` and a short message with no secrets.

`heartbeat_at` is our own column, apart from the pg-boss heartbeat. A job that hangs inside the page loop stops updating it.

**Stale run.** A run is stale when its status is `running` and `heartbeat_at` is older than 3 heartbeat intervals (180 s), or `started_at` is older than `expireInSeconds` (7200 s). `isStale()` in `apps/back/src/scrape/status/run-state.ts` has the rule for the endpoint and the stale check. The stale state is computed on read, because the worker that must set a status is the one that crashed. When the queue retries a job, the new run sets the old row to `interrupted`: a cycle job sets the running runs of the same site and cycle, a query job the running runs of the same job.

**Endpoint `GET /admin/scrape-status`** (change `261217-1357`). In the API process, role `admin`, read-only, no parameters. It reads only PostgreSQL, so it works when the worker is down. The response `data` is `ScrapeStatus` of `@repo/shared`. The API reads `SCRAPER_SITES`, so the back app and the worker need the same value.

- The cycle with the latest slot: `id`, `startedAt`, `deadlineAt`, `state` (`running`, `done`, `late`). `done` means each enabled site has a `done` or `blocked` run of the cycle. `late` means the deadline is past and the cycle is not done.
- One item for each enabled site, in the order of `SCRAPER_SITES` (the run of the site with the latest start, of any kind): `site`, `state` (`idle`, `running`, `stale`, `done`, `failed`, `blocked`, `interrupted`), `runId`, `kind`, `queriesDone`, `queriesTotal`, `currentQuery` (the keyword only), `pages`, `found`, `newCount`, `startedAt`, `heartbeatAt`, `finishedAt`, `durationSeconds`, `errorKind`.
- The list has one item for each site, so it needs no pagination.
- Only `errorKind`: no error message, no stack traces, no SQL and no job ID (SEC-05.5, SEC-10.1).

**Endpoint `GET /health/scrape`** (change `261229-1510`). In the API process, public, for the check from outside the server. The due cycle is the latest scheduled cycle with a deadline in the past (`lastDueSlot()`). The answer is `200` when this cycle has a row and each enabled site has a `done` or `blocked` run in it, else `503`. It tells no site, no time and no error. The GitHub workflow `scrape-watch.yml` calls it at 09:17 and 17:17 UTC, after the two cycles ([`deployment.md`](deployment.md) §4).

### 5.5 Worker logs

The worker writes JSON lines to stdout with the existing logger (`LOG_FORMAT=json`, `createLogger()` in `apps/back/src/common/logging/`). The context is the site. The developer follows a cycle live with `docker compose logs -f worker`.

| Event        | Level   | Fields                                                                       |
| ------------ | ------- | ---------------------------------------------------------------------------- |
| Job start    | `log`   | `site`, `cycleId`, `runId`, `queriesTotal`                                   |
| Query start  | `log`   | `site`, `runId`, `queryId`, `keyword`, `index`                               |
| Page         | `log`   | `site`, `queryId`, `page`, `status`, `ms`, `cards`, `new`                    |
| Query end    | `log`   | `site`, `queryId`, `pages`, `found`, `new`, `ms`                             |
| Retry        | `warn`  | `site`, `queryId`, `errorKind`, `attempt`, `delayMs`                         |
| Error, block | `error` | `site`, `queryId`, `errorKind`, short message, URL path with no query string |
| Job end      | `log`   | `site`, `runId`, `status`, `queriesDone`, `pages`, `found`, `new`, `ms`      |

The log has no request bodies, no cookies, no tokens and no HR contacts (SEC-10.6). `safeFetch()` already writes one line for each request.

**Log history.** Only the worker container uses the Docker `journald` log driver with the tag `houndex-worker`; the other containers keep the `local` driver. The history stays after a deploy, and `docker compose logs` still works (dual logging). The journal keeps up to 1 GB and 30 days (persistent storage, drop-in file `/etc/systemd/journald.conf.d/houndex.conf`). Read the history on the server with `journalctl -t houndex-worker -o cat` and filter it with `jq`. The server time is UTC.

## 6. Data

### 6.1 Tables

The names are a draft. The specs give the columns. The tables of the users (`search_request`, `search_request_site_query`, `user_vacancy` and `user_vacancy_event`) are in [`user-data-architecture.md`](user-data-architecture.md).

Search and vacancy data:

```mermaid
erDiagram
  search_request ||--o{ search_request_site_query : "is split into"
  site_query ||--o{ search_request_site_query : "is shared by"
  site_query ||--o{ posting_match : "finds"
  vacancy_posting ||--o{ posting_match : "is found by"
  vacancy ||--|{ vacancy_posting : "is published as"
```

Run log:

```mermaid
erDiagram
  scrape_cycle ||--o{ scrape_run : "has"
  scrape_run ||--o{ scrape_run_query : "has"
  site_query ||--o{ scrape_run_query : "is done in"
  scrape_run ||--o{ scrape_snapshot : "saves"
```

| Table                       | Content                                                                                                                                                                                                                                                                                                    |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `search_request`            | The search request of a user (MVP-07, change `261223-0914`). Exclusion words and minimum salary stay here and apply to the feed and the digest.                                                                                                                                                            |
| `site_query`                | Site, normalized keyword, filters, hash of these fields (unique), `pinned` flag, time of the last scrape. No stored active flag: a site query is active when it is pinned or when a search request has an active link to it.                                                                               |
| `search_request_site_query` | Link between a search request and a site query. An active link has no `ended_at`; an ended link stays as the history (change `261223-0914`).                                                                                                                                                               |
| `scrape_cycle`              | One cycle: `slot` (unique: the start hour, or the start minute of a manual cycle), start time, deadline.                                                                                                                                                                                                   |
| `scrape_run`                | One run of a site job: status, progress, heartbeat, totals, error class (section 5.4).                                                                                                                                                                                                                     |
| `scrape_run_query`          | One site query in a run: status (`done`, `failed`), pages, found, new. The checkpoint.                                                                                                                                                                                                                     |
| `vacancy_posting`           | A vacancy on one site: (`site`, `external_id`) unique, `url`, normalized fields (with the site `categories` in lower case), `raw`, `content_hash`, `published_at`, `site_updated_at`, `first_seen_at`, `last_seen_at`, `content_changed_at`, `checked_at`, status (`active`, `closed`), canonical vacancy. |
| `vacancy`                   | Canonical vacancy: dedup key (normal index, not unique), `last_seen_at` (the latest of its postings).                                                                                                                                                                                                      |
| `posting_match`             | Which site query found which posting, and `created_at`: when it found the posting first. The filter "keywords that found it" (MVP-09) and the digest use it.                                                                                                                                               |
| `scrape_snapshot`           | A saved response: run, site, URL, status, headers, gzipped body, error class, `created_at` (section 8.2).                                                                                                                                                                                                  |
| `alert_event` (outbox)      | The alert events, so an event is not lost when the process crashes. `sent_at` is `null` until the alert channel sends the row (section 9).                                                                                                                                                                 |

### 6.2 Common vacancy shape

Each adapter converts a card to the same shape:

- `site`, `externalId`, `url` (link to the original);
- `title`, `companyName` (`null` for an anonymous vacancy);
- `salary`: min, max, currency, period (`null` when there is no salary);
- `cities`, `remote`, `experience`, `englishLevel` (when the site gives them);
- `publishedAt`, `updatedAt` in UTC;
- `description`, `hrEmail` (from the vacancy page or the feed);
- `raw`: the source fields of the card as JSON. With `raw`, old records can be processed again when the parse gets better, with no new requests to the site.

**Shared normalizers:** relative dates ("2 дні тому", "вчора") and dates with no year to UTC by Kyiv time; salary to a range and a currency; company name (case, quotes, legal forms ТОВ, ТзОВ, LLC, Inc); title (case, extra spaces).

### 6.3 Data flow

1. A user saves a search request (MVP-07). The system splits it into site queries, finds the existing ones by the hash or makes new ones, and links them to the search request (MVP-13). It asks the worker to scrape the site queries that were not active.
2. The cycle job adds one site job for each enabled site.
3. For each site query, the engine requests the result pages until a stop rule is true. The adapter parses the cards, zod checks each card, and the adapter converts it to the common shape.
4. For a new posting, the engine requests the vacancy page when the list has no full text and no HR email. The Happy Monday feed, the DOU RSS and the Djinni JSON-LD give the full text, so the vacancy page is needed only for the HR email (section 13).
5. Ingest writes each card in one transaction: the posting (level 1), the canonical vacancy (level 2, only for a new posting) and the `posting_match` row (section 7).
6. The job writes its totals to `scrape_run`.
7. The digest job selects the new canonical vacancies that the site queries of a user found after the last digest, applies the exclusion words and the minimum salary, and sends them.

**Freshness.** A vacancy is fresh when `coalesce(site_updated_at, published_at)` is less than 14 days old (`FRESH_DAYS`). Djinni gives the time of the last update as `published_at`, DOU gives the publication, and Happy Monday also gives only the publication, because its update time is new each day (change `261229-1508`). So `site_updated_at` is `null` for all three sites. `apps/back/src/vacancy/freshness.ts` (change `261217-1358`) has the rule for code (`isFreshPosting()`) and for SQL (`freshPostingSql()`), and the stop rules, `matchFeed()`, the dedup candidate window and the Happy Monday `since` of a full read use its constant. The feed query (`feedSql()` in `apps/back/src/vacancy-feed/feed-sql.ts`, change `261223-0917`) computes it. The index `vacancy_posting_fresh_idx` is on this expression. Old vacancies are never deleted (MVP-05).

**Closing check** (not built yet: a later change adds it). The daily job at 03:00 selects the postings that are `active`, have a user status (for example "applied", table `user_vacancy`, change `261223-0916`) and were not checked in the last 24 hours. It requests their vacancy pages. A `404` or a "closed" marker sets the posting to `closed`. Other answers change nothing.

## 7. Deduplication

```mermaid
flowchart TD
  S(["Card from the adapter"]) --> A["upsert posting by<br/>site + externalId"]
  A --> N{"new posting?"}
  N -- "yes" --> L["lock the dedup key"]
  N -- "no" --> U["update the known posting"]
  L --> C{"candidate found?"}
  C -- "yes" --> K["link posting<br/>to the candidate"]
  C -- "no" --> V["make canonical vacancy<br/>and link posting"]
  K --> M["write posting_match"]
  V --> M
  U --> M
  M --> E(["Commit"])
```

**Level 1: the same vacancy on the same site.** The write reads the posting by (`site`, `external_id`) with `FOR UPDATE`, then inserts or updates it. One site job at a time gives one writer for each site. The unique index on (`site`, `external_id`) is the last guard: a second insert fails the transaction, and the retry of the job writes the card again.

- The `externalId` must be stable: remove the query strings that change (for example the DOU "hot" link).
- A known posting is seen again: set `last_seen_at` of the posting and of its canonical vacancy to now. When `content_hash` (title, company, salary, cities, description) is different, overwrite all scraped fields and `raw`, and set `content_changed_at`. The latest version wins; old versions are not kept. A `closed` posting that the site shows again becomes `active`.
- The user data (statuses of MVP-10) is in other tables, so the overwrite does not touch it.
- Two keywords that find the same vacancy give one posting and two `posting_match` rows.

**Level 2: the same vacancy on different sites.** It runs only for a new posting.

1. Make the dedup key from the normalized company and title (`dedupKey()` in `apps/back/src/vacancy/dedup-key.ts`, change `261217-1354`):
   - with a company: `named:<company>|<title>`;
   - with no company: `anon:<title>|<publication date, Kyiv time>`;
   - company: lower case, no quotes and apostrophes, `.` and `,` become spaces, no legal forms as whole words (`тов`, `тзов`, `фоп`, `пп`, `прат`, `пат`, `llc`, `inc`, `ltd`, `gmbh`, `corp`, `llp`). A company of only a legal form is no company;
   - title: lower case, `–` and `—` become `-`;
   - both: one space between words, no spaces at the edges. The key has at most 520 characters.
2. Find a candidate: a canonical vacancy with the same key and `last_seen_at` in the last 14 days. An older vacancy is not a candidate: a repost after months is a new vacancy.
3. Anonymous key only: the candidate must have no posting from the same site. Two anonymous vacancies with the same title on the same day on one site are most likely two employers.
4. Candidate found: link the posting to it and set its `last_seen_at` to now. No candidate: make a new canonical vacancy with the key.
5. A later change of the title or the company does not move a posting to another vacancy: the key of a vacancy does not change. The rows of before the key have `legacy:<id>`.

**Parallel site jobs.** Two site jobs can find the same vacancy in the same second. Steps 2 to 4 run in one interactive `prisma.$transaction` after a transaction lock on the key: `pg_advisory_xact_lock(hashtextextended(<dedup key>, 0))`. Jobs with other keys do not wait. PostgreSQL frees the lock at commit, at rollback and when the connection drops. The dedup key has a normal index, not a unique index, because two canonical vacancies with the same key are valid (a repost, two anonymous employers).

## 8. Errors and retries

### 8.1 Response classes

| Class                      | Signs                                                                                                    | Retry                                             | Action                                                 | Alert                                   |
| -------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------ | --------------------------------------- |
| Network and timeout        | Connection reset, DNS error, `TIMEOUT` from `safeFetch()`                                                | 2–3 times, growing delay with jitter (2, 8, 30 s) | Then the job fails, and the queue retries it once      | `job.dead` when the retries do not help |
| Overload                   | `429`, `503`, `Retry-After`                                                                              | After `Retry-After`                               | Lower the rate of the site until the end of the cycle  | None yet: future work (section 9)       |
| Site server error          | `500`, `502`, `504`                                                                                      | As network                                        | As network                                             | As network                              |
| Block                      | `403`, a captcha or "Just a moment" page, `cf-mitigated` header, redirect to login                       | No                                                | Stop the site until the end of the cycle. Never bypass | Critical, at once                       |
| Result page not found      | `404` for a result page                                                                                  | No                                                | A request build bug, or the site changed its URLs      | Critical                                |
| Vacancy not found          | `404` or a "вакансія закрита" marker on the vacancy page                                                 | No                                                | Not an error: the "closed" signal                      | No                                      |
| Layout changed             | `200` with no list container, or more than 20% of cards fail the schema, or 0 cards with no empty marker | Once (for a cut response)                         | The job fails, a snapshot is saved                     | Critical, once for each site in a cycle |
| Empty result               | `200` with a "nothing found" marker                                                                      | No                                                | A normal result                                        | No                                      |
| Wrong type or too large    | `RESPONSE_TOO_LARGE`, unexpected `Content-Type`                                                          | No                                                | The job fails                                          | `job.dead` when the retries do not help |
| Our code or database error | Exception in the parse or the write                                                                      | No, at request level                              | The job fails, the queue retries it                    | `job.dead` when the retries do not help |

Rules:

- Check a response by positive signs: the list container is there, or the empty-result marker is there. A small `200` response is usually a block or an empty result, not a network failure.
- Retries on two levels multiply (3 request retries × 3 job retries = 9 requests for one page). Use one retry budget for each site in a cycle.
- Check the cards one by one. One bad card does not fail the page, but the share of bad cards counts.
- A scrape error has its own type (for example `ScrapeError` with a `kind` from the table). `CustomException` is for HTTP responses to a client, and a scrape error never goes to a client. The classifier maps the `reason` of `OutboundRequestError` to a class.
- The success rate of a site comes from `scrape_run`, not from the logs.

**Implementation (change `261217-1330`, `apps/back/src/scrape/errors/`, `scrape-fetcher.ts`).** The kinds of `ScrapeError`:

| Kind             | Retry in the run         | Run end                             |
| ---------------- | ------------------------ | ----------------------------------- |
| `network`        | Yes: 2, 8 and 30 s ±20%  | `failed`, the queue retries the job |
| `server`         | Yes: 2, 8 and 30 s ±20%  | `failed`, the queue retries the job |
| `overload`       | Yes, after `Retry-After` | `failed`, the queue retries the job |
| `block`          | No                       | `blocked`, no job retry             |
| `list-not-found` | No                       | `failed`                            |
| `layout`         | Once, in the engine      | `failed`                            |
| `type`           | No                       | `failed`                            |
| `unexpected`     | No                       | `failed`                            |
| `internal`       | No                       | `failed`                            |

`classifyResponse()` checks a response in this order, and the first match wins:

1. `block`: status `403`, a `cf-mitigated` header, `Just a moment...`, `cf-chl-` or `Enable JavaScript and cookies to continue` in the first 16 KB of the body, `login` in the path of the final URL, or `detectBlock()` of the adapter.
2. `overload`: status `429` or `503`, with the wait of `Retry-After`.
3. `server`: status `500`, `502` or `504`.
4. `notFound` (not an error): status `404` or `410` of a vacancy page.
5. `list-not-found`: status `404` or `410` of a result page.
6. `unexpected`: another status that is not `2xx`.
7. `type`: the media type of `Content-Type` is not one of the adapter.
8. `ok`.

`toScrapeError()` maps the errors of `safeFetch()`: `TIMEOUT`, `INVALID_RESPONSE` and a Node.js error code are `network`; `RESPONSE_TOO_LARGE` is `type`; the other refusals are `unexpected`; another error is `internal`. `ScrapeFetcher` (one for each run) makes at most 3 retries for one request and 20 in all (the retry budget); `Retry-After` is 60 s by default and at most 300 s. After an overload, it waits the pace before each request: 2 s, then double, at most 30 s. A retry waits the longer of its own wait and the pace.

### 8.2 Snapshots

When a response is classified as "layout changed" or "block", the engine saves it to `scrape_snapshot`.

- At most one snapshot for each site and error class in a cycle.
- The body is gzipped: at most 5 MB before gzip (the limit of `safeFetch()`), usually 20–100 KB after.
- The headers have no `Set-Cookie` and no `Cookie` values (SEC-10.6).
- The alert `parser.layout_changed` or `site.blocked` gives the snapshot ID.
- The daily job (`DailyMaintenanceJob`) deletes the snapshots older than 30 days, 500 rows in one statement. It checks the job signal between two statements, so a stop of the worker ends it, and the retry deletes the rest.
- To read a snapshot, export the body to a file and run `gunzip`. A snapshot is also a ready fixture for the adapter tests.

**Saved pages (development only).** With `SCRAPER_SAVE_PAGES=true` in `apps/back/.env`, the worker saves each response of a site as a file, not only a block or a layout change (change `261223-1517`).

- One run is one folder: `apps/back/scraped-pages/<site>/run-<run ID>/`. A file name has the number of the response, the site query and the status, for example `001-q12-200.html`.
- `pages.jsonl` in the folder has one line for each file: the file name, the time, the site query ID, the URL, the status and the content type.
- To find a wrong vacancy, open the page in the browser and compare it with `vacancy_posting`. A saved page can become a fixture of the adapter tests: remove the names and the contacts of people first.
- Houndex does not delete the files, and Git ignores the folder. Delete it when you do not need it.

## 9. Alerts

The scraper and the email digest call only `ALERT_PORT.send(event)` (`apps/back/src/alerts/`, change `261217-1355`). An event has a type, a level (`critical` or `warning`), the site, the cycle, the run and flat `details`. `OutboxAlertService` writes the event to the table `alert_event` (an outbox) and one log line: `error` for a critical event, `warn` for a warning. The dedup key of the row gives one event of a type for a site in a cycle, in a query run or for a job: a second one writes no row and no log line. `sent_at` stays `null` until `AlertEmailJob` sends the row. A failed send of a site job is logged and does not change the end of the run.

| Source                                                                         | Event                                                                                                                                                                                                 | Level               | Change        |
| ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | ------------- |
| Site job, a run ends `blocked`                                                 | `site.blocked`: site, cycle, run, error kind                                                                                                                                                          | Critical            | `261217-1355` |
| Site job, a run fails with the kind `layout`                                   | `parser.layout_changed`: site, site query, message. The snapshot has the same run                                                                                                                     | Critical            | `261217-1355` |
| Site job, a run fails with the kind `list-not-found`                           | `parser.list_not_found`: site, site query, message                                                                                                                                                    | Critical            | `261217-1355` |
| Site job, a cycle run ends `done`                                              | `cycle.degraded`: the runs of the site in the cycle found 0 vacancies, and the runs of the last earlier cycle with a `done` run found some (`previousFound`). For a feed site, it means an empty feed | Warning             | `261217-1355` |
| Dead-letter queue `scrape-dead`, a site job used all retries                   | `job.dead`: site, kind of the job, cycle or site query. It also covers a database write error of the ingest (`ingest.failed`) that the retries do not fix                                             | Critical            | `261217-1355` |
| `StaleCheckJob` (every 5 minutes)                                              | `job.stale`: site, run, last `heartbeat_at`, queries done and total                                                                                                                                   | Critical            | `261217-1357` |
| `EmailDigestJob` (19:00)                                                       | `email.stopped`: the kind of the email error. One event for each day and kind. A used up limit or a refused account is critical, a digest that no try sent is a warning                               | Critical or warning | `261226-1415` |
| Outside check (GitHub workflow `scrape-watch.yml`, after each scheduled cycle) | `cycle.missed`: the cycle did not start or did not finish by the deadline, or the server does not answer. It is a failed run of the workflow and an email of GitHub, not a row of `alert_event`       | Critical            | `261229-1510` |

**Alert email** (change `261229-1509`). Every 5 minutes, `AlertEmailJob` sends the rows with `sent_at` `null` to `support@houndex.online`: one email with 50 alerts at most. The email tells for each alert what happened, where, when and what to do (`alert-template.ts`). When the send fails, the rows stay, and the next run tries again. The idempotency key comes from the IDs of the rows, so a repeated send gives no second email. With no `RESEND_API_KEY` in production, the job does not run, and the log of the worker tells it.

The message of an event has no line breaks, at most 200 characters, and no query string of a URL. `details` never has a request body, a cookie, a vacancy text or an HR contact (SEC-10.6, SEC-03.10). A crashed worker cannot report itself, and the stale check runs in the same worker. Only the outside check `cycle.missed` covers a worker or a server that is down. An alert for a high error share or for the overloads of a whole cycle is future work (section 13).

## 10. Integration rules

**Existing code to use:**

- All scraper requests go through `safeFetch()` (`apps/back/src/common/outbound/`): host allowlist, 120 s timeout (change `261224-1144`), 5 MB limit, checked redirects, `HostLimiter`, one log line for each request. Add each site host to `ALLOWED_HOSTS` (SEC-08.1).
- Check each card with a zod schema before the write; save only the needed fields (SEC-08.5).
- Logs: `createLogger()` with `LOG_FORMAT=json`; never log cookies, tokens, request bodies or HR contacts (SEC-10.6).
- Writes that belong together run in one `prisma.$transaction` (SEC-10.4). Raw SQL (the advisory lock) uses `$executeRaw` with parameters.
- The worker registers the existing process error handlers and shutdown hooks.
- The admin endpoint uses the role check of the access control and the global error filter: no stack, no SQL (SEC-05.5, SEC-10.1).
- The worker network reaches only the site hosts and PostgreSQL (SEC-08.8).

**To connect a new site:** add the adapter file, the saved pages of the site as test fixtures, the host in the allowlist, the filters of the site in the site filter catalog (`site-filter.seed.ts`, and the own parameters of the adapter in `site-filter-rules.ts`), and the site ID in `SCRAPER_SITES`. The rest of the code is shared.

**Adapter contract (summary).** The code is `SiteAdapter` in [`apps/back/src/scrape/engine/site-adapter.ts`](../apps/back/src/scrape/engine/site-adapter.ts) (change `261217-1331`); the engine is `scrape-engine.ts` next to it. An adapter has:

| Member                  | Purpose                                                                  |
| ----------------------- | ------------------------------------------------------------------------ |
| `id`                    | Site ID: `djinni`, `dou`, `happymonday`                                  |
| `mode`                  | `search` (by keyword) or `feed` (sync a feed and match locally)          |
| Build list request      | From a site query and a cursor to a request for `safeFetch()`            |
| Parse list              | From a response to cards, the next cursor and the empty-result marker    |
| Card schema             | zod schema of one card                                                   |
| Convert                 | From a card to the common vacancy shape                                  |
| Vacancy page (optional) | Build and parse the vacancy page request, when the list has no full text |
| Block check (optional)  | Find the own captcha or login page of the site                           |

**Adapter tests.** Each adapter is tested on saved real pages (HTML, RSS, JSON), with no network. When a site changes its layout, save the new page as a fixture and fix the parse. The responses of the test run of 2026-12-15 are on the server in `~/houndex-scrape-test/`.

## 11. Load and capacity

These numbers are an estimate. Measure the real numbers in the first test run.

- 100 active users × 2 search requests × 10 keywords give up to 2000 pairs for each site. Many keywords are equal (React, Node.js, QA), so a site has about 150–300 site queries.
- With 1–2 result pages for each site query and vacancy pages only for new records: 400–800 requests for each site in a cycle. With 3 s between requests: 20–40 minutes for each site. The sites run in parallel.
- The Happy Monday feed does not depend on the number of users.
- The MVP-02 limit "20 requests to a site for each user" is the number of site queries of a user (2 search requests × 10 keywords), not a limit on HTTP requests.

## 12. Accepted limits of the MVP

- One worker process: the request rate of a site is kept only in its memory.
- An anonymous posting and a named posting of the same vacancy are not merged.
- Titles must be equal after normalization. Similar titles ("Node.js Developer", "Node.JS Engineer") stay apart.
- Deduplication runs only for a new posting. A later title change does not move the posting; the link can be changed by hand.
- Old versions of a vacancy are not kept.
- A vacancy is set to `closed` only when a user has a status on it. For the other vacancies, the 14-day freshness is enough.
- The DOU RSS gives about 25 latest vacancies of a search and has no pages. A site query runs two times a day, so it gets each new vacancy. The first run of a broad keyword can miss fresh vacancies after the first 25. More pages of the HTML list need a `POST` with the CSRF token of the page.

## 13. Future work

**To decide in the specs:**

- The source of the HR email for each site. The Djinni test pages had no HR email in the text.
- Move the test responses from `~/houndex-scrape-test/` on the server to the adapter fixtures.
- The closing check (section 6.3) with the user statuses of MVP-10: a `detail` request and a "closed" marker in each adapter, and the vacancy page requests through the queue and the rate of their site.

**After the MVP:**

- An action on the page `/admin/scrape-status` to stop or restart the job of a site.
- A similarity check of titles with `pg_trgm` (stricter deduplication).
- A history table for old versions of a vacancy.
- Several worker processes: a shared rate limit in PostgreSQL, or BullMQ with Redis.
- Worker threads (for example piscina) for the parse, only when the event loop lag of the worker grows.
- Meilisearch or Typesense, only when PostgreSQL search becomes slow.
- Work.ua and Robota.ua, only through a legal way (section 2).
- An alert for a high error share of a site, or for the overloads of a whole cycle.
