# Scraper architecture (research)

This page is the research for the vacancy scrapers: the check of the five sites, the tool and queue choice, the architecture, the data flow, the error classes, the gaps of the first plan and the test parsing results from the server. It is not a spec. The OpenSpec changes for MVP-02, MVP-03, MVP-04 and MVP-13 will hold the requirements, and they will refer to this page.

Status: research, 2026-12-14; test parsing from the server, 2026-12-15 (section 12). No code exists yet. The MVP features (MVP-xx) are in the business requirements document "Houndex MVP" (Google Drive).

**Inputs:** one developer, deadline 2027-02-28, the stage "parsers of five sites and shared search requests" has 3 weeks. Sites of the MVP: Djinni, DOU, Happy Monday. Work.ua and Robota.ua were removed from the MVP on 2026-12-15 (section 1, result 4). Stack: NestJS 12 (ESM), PostgreSQL + Prisma, Node 26. The back app already has `safeFetch()` with the host allowlist, the timeout, the response size limit and the per-host rate limit (`HostLimiter`), and also `CustomException` and the process error handlers.

## 1. Main results

1. **No browser (Playwright) for the MVP.** The three MVP sites give vacancies with no JavaScript: Djinni and DOU render the list on the server and have RSS, Happy Monday has an official JSON feed. An HTTP request through `safeFetch()` and a parse of HTML, XML or JSON is enough. In scraping, a browser is mostly needed to pass anti-bot checks, and the project position forbids to bypass them.
2. **Elasticsearch is a search engine, not a scraping tool.** For deduplication (MVP-03), a normalized key with an index and a lock in PostgreSQL is enough (section 5.1). For the feed search, PostgreSQL full-text search and the `pg_trgm` extension are enough. Elasticsearch adds a JVM service (1–2 GB of memory or more) and a sync between two stores.
3. **Happy Monday has an official feed for aggregators** (JSON and XML, no key, 30 requests per minute for each IP). Use it instead of a page parse. This also changes the legal view: the feed is for aggregators, on the condition that a link goes to the original (`url` field). The feed has no keyword search, so an adapter needs a second mode: sync the feed and find the matches locally.
4. **Robota.ua and Work.ua send a Cloudflare challenge to the server.** The test run from the server (section 12) got `403` with `cf-mitigated: challenge` on Robota.ua (site and `api.robota.ua`) and on Work.ua. Djinni, DOU and Happy Monday answered `200`. Per the project position, a site with a challenge is not connected. **Decision (2026-12-15): Work.ua and Robota.ua are removed from the MVP.** The MVP sites are Djinni, DOU and Happy Monday.
5. **Use pg-boss for the job queue.** It runs in the same PostgreSQL, needs no Redis, and has cron with a time zone, retries with backoff, singleton jobs and a dead-letter queue. The rate limit for a site is already in `HostLimiter` and works while there is one worker process. BullMQ with Redis is better when several worker processes need one shared limit.
6. **Main gaps of the plan:** a job for each site runs long, so it needs a checkpoint for each site query, a heartbeat and a stop between pages; the error classes are more than "network or other"; the full vacancy text and the HR email are only on the vacancy page, which needs more requests; the status "closed" (MVP-04) cannot come from "not found in the search result"; the scraper must not send a notification for each vacancy. Section 7 has all gaps and fixes.

## 2. Check of the sites

The check was done on 2026-12-12 to 2026-12-14 by reading pages, `robots.txt` files and docs. The requests did not come from the server IP. The test run from the server is in section 12: it found a Cloudflare challenge on Work.ua and Robota.ua.

| Site         | How to get the list                                                                                                                                                                                                                         | JS needed     | Anti-bot protection                                                                                                                | `robots.txt`                                                                                                                                                                | Notes                                                                                                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Djinni       | HTML: `/jobs/?primary_keyword=…`. RSS: `/jobs/rss/` with the same parameters (10 items: title, link, description, pubDate, guid, category)                                                                                                  | No            | Not seen                                                                                                                           | `/jobs` is allowed. `/q`, `/jobs2`, `/developers`, `/free-jobs`, `/set_lang` are closed                                                                                     | Anonymous vacancies have no company. The list has a relative date ("updated 3d ago"), RSS has the exact date. RSS has no separate company and salary fields: they are only in the text.                                                |
| DOU          | HTML: `/vacancies/?category=…` (20 cards, then the "Більше вакансій" button: `POST /vacancies/xhr-load/` with the CSRF token of the page). RSS: `/vacancies/feeds/?category=…` (company, salary and city in the title, text, exact pubDate) | No            | Cloudflare is in front of the site, but no challenge was seen                                                                      | The general rules close only service paths. About 40 named bots are closed fully                                                                                            | The card date has no year: a risk at the turn of the year. The DOU rules (p. 2.5) forbid collection with no consent. RSS is simpler and more stable than HTML: check it first.                                                         |
| Work.ua      | HTML: `/jobs-<keyword>/`, vacancy page `/jobs/<id>/`                                                                                                                                                                                        | No            | Not seen                                                                                                                           | Filter parameters are closed (`salaryfrom`, `days`, `experience`, `employment`, `sort`, `anyword`, `regionId` and others), and paths like `/jobs-*-/`. `page` is not closed | Filters as query parameters go against `robots.txt`: build the Work.ua filters (MVP-07) on category paths, or drop some filters. The date is relative in the text and exact in the `title` attribute.                                  |
| Robota.ua    | HTML: `/zapros/<keyword>/ukraine` is rendered on the server. A JSON API exists at `api.robota.ua` (third-party plugins use it for company vacancies and the city dictionary)                                                                | No (our read) | A third-party vendor reports a Cloudflare managed challenge that needs a browser and a Ukrainian residential IP. We did not see it | All allowed except service paths. JoobleBot is closed fully                                                                                                                 | Check from the server IP. If the HTML is behind the challenge, check the JSON API. If it is closed too, do not connect the site.                                                                                                       |
| Happy Monday | Official feed: `/jobs-feed.json` and `/jobs-feed.xml`, category dictionary `/jobs-feed-categories.json`. Parameters: `category`, `since`, `page`, `per_page` (100 or less)                                                                  | No            | 30 requests per minute for each IP. Over the limit: `429` with `Retry-After: 60`                                                   | Not needed: the feed is for other systems                                                                                                                                   | No keyword search. Fields: id, title, url, description, company, salary, cities, categories, job_level, english_level, published_at, updated_at, expires_at. The group "IT-розробка" has 24 categories. Link to the original by `url`. |

## 3. Tools

| Tool                                         | What it is                                                                        | When it is needed                                   | Decision for Houndex                                                                                                                                                                                                       |
| -------------------------------------------- | --------------------------------------------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| HTTP request (`safeFetch()` on `node:https`) | A plain request of a page or an API                                               | The data is in HTML, RSS or JSON                    | The main way. `safeFetch()` already gives the host allowlist, a 10 s timeout, a 5 MB limit, manual redirects, the per-host limit and a log line for each request (SEC-08). All scraper requests go only through it.        |
| cheerio                                      | HTML parse with CSS selectors, no browser                                         | HTML rendered on the server                         | Djinni (JSON-LD in the HTML), DOU (if HTML is chosen).                                                                                                                                                                     |
| fast-xml-parser                              | XML parse                                                                         | RSS                                                 | DOU and Djinni, if RSS is chosen.                                                                                                                                                                                          |
| zod (already in the back app)                | Data schemas                                                                      | The check of each vacancy card                      | SEC-08.5: check the response with a schema before you save it.                                                                                                                                                             |
| Playwright                                   | A real browser that code controls                                                 | The data comes only after JS, a login, clicks       | Do not use. Example from Apify: a move from Playwright to cheerio made a scraper about 10 times faster, and the Docker image went from 2.3 GB to 450 MB. Keep it as a fallback for a site that becomes an SPA with no API. |
| Crawlee                                      | A scraping framework: queue, retries, sessions, CheerioCrawler, PlaywrightCrawler | A fast start of a stand-alone crawler               | Do not use. It repeats the queue, the retries and the limits of pg-boss and `safeFetch()`, and goes around the SEC-08 checks.                                                                                              |
| Elasticsearch                                | A search engine                                                                   | Full-text and fuzzy search on millions of documents | Not in the MVP. Use a dedup key with an index (section 5.1), PostgreSQL full-text search (`tsvector`) and `pg_trgm` for similar titles. If search becomes slow, look at Meilisearch or Typesense first: they are lighter.  |

## 4. Architecture

### 4.1 Parts

- **Site registry and adapters.** One adapter for each site: request build, response parse, card schema, conversion to the common shape. The `.env` file holds only the list of enabled sites (for example `SCRAPER_SITES=djinni,dou,happymonday`). The hosts and limits stay in code, because SEC-08.1 needs one file with the host list. At start, the app checks that each enabled site has an adapter.
- **Site queries (`site_query`).** The search request of a user is split into site queries: site, one normalized keyword, sorted site filters (MVP-13). Equal site queries are stored once. The request builder of an adapter gets a site query, not a user.
- **Scrape engine.** Code that all sites share: the loop over pages, the request through `safeFetch()`, the response classification, the parse, the check, the stop rules, the vacancy-page requests, the handoff to ingest.
- **Response classifier.** Tells what came back: data, empty result, block, page not found, temporary error or changed layout (section 6).
- **Retry policy.** One for all sites: which error classes to retry, how many times, with which delay.
- **Ingest.** Normalization, write by a unique key, deduplication, the link between a vacancy and the site queries that found it.
- **Scheduler and queue.** pg-boss: cycle schedule, one queue for each site, job retries.
- **Run log.** Table `scrape_run`: one row for each site job with its progress and totals. Table `scrape_run_query`: one row for each site query of the job. The success rate of a site in a cycle and the run status (section 4.8) come from them.
- **Alert port.** Interface `AlertPort.critical(event)`. For now it writes to the log and to an event table. Later the admin Telegram channel connects to it (section 8).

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
  ENG -- "block, layout change" --> AL["AlertPort"]
  DB -- "new vacancies" --> NOT["digest job<br/>(own schedule)"]
```

### 4.2 Adapter contract

To connect a new site, add: the adapter file, saved pages of the site for the tests, the host in the allowlist, the filter table of the site. The rest of the code is shared. A draft of the contract (the spec gives the details):

```ts
interface SiteAdapter<Raw> {
  id: SiteId; // 'djinni' | 'dou' | 'happymonday'
  mode: 'search' | 'feed'; // search by keyword, or sync a feed
  buildListRequest(query: SiteQuery, cursor: Cursor | null): RequestSpec;
  parseList(response: SafeResponse): ParsedPage; // cards, next cursor, empty-result marker
  itemSchema: z.ZodType<Raw>; // check of one card
  toPosting(raw: Raw, ctx: ParseContext): PostingDraft; // common shape
  detail?: {
    // vacancy page, when the list has no full text
    buildRequest(url: string): RequestSpec;
    parse(response: SafeResponse): DetailFields;
  };
  detectBlock?(response: SafeResponse): boolean; // the site's own captcha or login page
}
```

Mode **search** (Djinni, DOU): one site query gives one or more result pages. Mode **feed** (Happy Monday): the job gets the IT categories of the feed with the `since` parameter, and the system finds the keyword matches locally. The feed is small and made for aggregators, so this does not go against the rule "only by user requests".

**Adapter tests.** For each site, save real pages (HTML, RSS, JSON) as fixtures and test `parseList` and `toPosting` on them. The tests need no network. When a site changes its layout, save the new page and fix the parse.

### 4.3 Common vacancy shape

Each adapter gives the same shape. The minimum fields:

- `site`, `externalId`, `url` (link to the original);
- `title`, `companyName` (`null` for an anonymous vacancy);
- `salary`: min, max, currency, period (`null` when there is no salary);
- `cities`, `remote`, `experience`, `englishLevel` (when the site gives them);
- `publishedAt` and `updatedAt` in UTC;
- `description` and `hrEmail` (from the vacancy page or the feed);
- `raw`: the source fields of the card as JSON.

`raw` is needed because MVP-05 sets the field list after the first parse. With `raw`, old records can be processed again when the parse gets better, with no new requests to the site.

Shared normalizers: relative dates ("2 дні тому", "вчора") and dates with no year (DOU) to UTC by Kyiv time; salary as a range and a currency; company name for deduplication (case, quotes, ТОВ/LLC); vacancy title (case, extra spaces).

### 4.4 Jobs and worker

- **Separate worker process.** The same NestJS code, a separate entry point (for example `worker.ts`), the same Docker image with another start command. A restart of the API does not stop the scrape, and the network of the worker can be limited to the needed hosts (SEC-08.8).
- **One job = one site in one cycle.** The job reads the active site queries of its site and does them one after another. All requests to a site come from one place, so the rate of the site is easy to keep, and a block stops the whole site at once.
- **One queue for each site, concurrency 1.** Only one job of a site runs at a time. `HostLimiter` keeps the rate for each host (`maxConcurrent: 1`, `minIntervalMs`). For Happy Monday, the interval is 2 s or more (30 requests per minute). The jobs of different sites run at the same time.
- **Checkpoint for each site query.** After a site query is done, the job writes its `scrape_run_query` row with the status `done` and adds 1 to `queries_done` of its `scrape_run` row. When the job is retried in the same cycle, it skips the site queries that are `done`. A failure in the middle loses only the current site query. The job is idempotent: a retry makes no duplicates, because the write uses the unique key (`site`, `externalId`).
- **Long job settings (pg-boss).** The default `expireInSeconds` is 15 minutes, and a site job can run 20–40 minutes or more. Set `expireInSeconds` above the longest expected cycle (for example 2 hours) and `heartbeatSeconds` (for example 60). With the heartbeat, a crashed worker is found in about a minute, not after the expiration. `retryLimit: 1`, and `singletonKey` = site + cycle, so a cycle never runs two jobs for one site.
- **No hard request limit.** Decision (2026-12-17): there is no limit on the number of requests to a site in a cycle. Soft pacing controls the load: the interval of `HostLimiter` between requests, and a pause after `429` or `503` with `Retry-After` (section 6). The stop rules (section 5, step 4) set the depth of each site query. A loop guard stops a site query when a next-page URL repeats; it protects against a parse bug and is not a load limit.
- **Graceful shutdown.** On `SIGTERM`, the worker takes no new jobs. The engine checks the abort signal between pages, finishes the current page, writes the checkpoint and ends the job as not finished. The queue retries it, and the retry starts from the first site query that is not `done`.
- **Site stop.** When a response is classified as a block, the job writes the event (section 8) and ends at once. The rest of the site queries wait for the next cycle.

### 4.5 Schedule

- Cron in the queue: `0 10,18 * * *` with the time zone `Europe/Kyiv` (MVP-04). The cycle job runs as one instance.
- The cycle job makes a `scrape_cycle` row and adds one job for each enabled site to the queue of the site. Each site job selects the site queries of its site that at least one user needs.
- Closing check: a pg-boss cron `0 3 * * *` (`Europe/Kyiv`), one instance. It selects the postings that are `active`, have a user status (for example "applied" or "interview", MVP-10) and are not checked in the last 24 hours. For each one it requests the vacancy page through the queue and the rate limit of its site. A `404` or a "closed" marker sets the posting to `closed` (MVP-04, section 7, gap 15). Other answers change nothing. The same job deletes page snapshots older than 30 days (section 6). Freshness needs no job (section 5, step 10).
- A cycle has a deadline (for example 10:50 and 18:50). An outside check uses it to find a cycle that did not finish (section 8).
- A new site query that is not in the database yet is scraped soon after it is made, not in the next cycle. Otherwise a user who makes a request at 12:00 sees an empty feed until 18:00. For this, add a small job for this one site query to the queue of its site. With concurrency 1 it waits while the cycle job of the site runs.

### 4.6 Load estimate

An example, not a measurement: 100 active users × 2 search requests × 10 keywords = up to 2000 pairs "keyword and filters" for each site. In the IT niche many keywords are equal (React, Node.js, QA), so a site probably has 150–300 unique site queries. With 1–2 result pages for each query and vacancy pages only for new records, this is 400–800 HTTP requests for each site in a cycle. With 3 s between requests, this is 20–40 minutes for each site; the sites run in parallel. The Happy Monday feed does not depend on the number of users. Measure the real numbers in a test run.

The MVP-02 limit "20 requests to a site for each user" is the number of site queries of a user (2 search requests × 10 keywords, MVP-07). There is no hard limit on HTTP requests (section 4.4): the cycle time grows with the number of site queries, and the interval of each site keeps the load low.

### 4.7 How a job runs and how much CPU it uses

- **A job does not take a CPU core.** Node.js runs the JavaScript of a process on one thread with an event loop. A job spends most of its time waiting: for the response of the site, and for the interval of `HostLimiter` (2–3 s between requests). While a job waits, the same thread runs the other jobs. So the jobs of all sites run at the same time in one worker process, and they share about one core.
- **CPU work of a page.** The parse of one page (cheerio on 100–500 KB of HTML, or an RSS or JSON parse), the zod check of the cards and the conversion take a few milliseconds to a few tens of milliseconds. The database write uses the CPU of PostgreSQL. Example: 800 pages × 20 ms = 16 s of CPU for a site in a 20–40-minute cycle, that is less than 2% of one core. This is an estimate: measure it in the test run.
- **Network and TLS** run in the libuv thread pool and the system, not in the event loop.
- **3 sites in parallel.** For the scrape, 1 core is enough, so 3 cores are more than enough. The server cores are shared with the API process, the front app (Next.js) and PostgreSQL, and these need more CPU than the scraper. The server in `docs/server-setup.md` has 4 vCPU and 2 GB RAM: memory is the tighter limit, not the cores. Each Node.js process uses about 100–300 MB, so watch the memory of the worker, the API, the front app and PostgreSQL together.
- **Concurrency inside a job gives nothing.** The interval of the site limits the rate, so parallel requests to one site do not make the job faster. Keep 1 request at a time inside a job.
- **When to add threads.** If the parse becomes slow, the event loop lag of the worker grows (the time a ready callback waits). Only then move the parse to worker threads (for example with piscina). The MVP does not need it.

### 4.8 Run status and stale runs

The developer must see if a site job runs now, finished, or stopped with no end (a stale run). pg-boss knows only the state of a whole job (`created`, `active`, `completed`, `retry`, `failed` in the table `pgboss.job`). It does not know which site query runs and how far the job got. So the job writes its own progress to `scrape_run`, and an admin endpoint of the API reads it.

**Progress fields of `scrape_run`** (one row for each site job):

| Field                                     | Written when                             | Content                                                      |
| ----------------------------------------- | ---------------------------------------- | ------------------------------------------------------------ |
| `site`, `cycle_id`, `job_id`              | Job start                                | Site, scrape cycle, pg-boss job ID                           |
| `status`                                  | Job start and job end                    | `running`, then `done`, `failed`, `blocked` or `interrupted` |
| `queries_total`, `queries_done`           | Job start, then after each site query    | Progress, for example 7 of 12                                |
| `current_query_id`                        | Start of each site query                 | The site query that runs now                                 |
| `pages`, `requests`, `found`, `new_count` | After each page                          | Totals of the job                                            |
| `heartbeat_at`                            | After each page, and at least every 60 s | The last sign of life of the job                             |
| `started_at`, `finished_at`               | Job start and job end                    | Time of the run                                              |
| `error_kind`, `error_message`             | Job end with an error                    | Error class of section 6 and a short message with no secrets |

`heartbeat_at` is our own column, apart from the pg-boss heartbeat. The engine writes it between pages, so a job that hangs inside a page loop also stops updating it.

**Stale run.** A run is stale when its `status` is `running` and one of these is true:

- `heartbeat_at` is older than 3 heartbeat intervals (for example 3 minutes);
- `started_at` is older than `expireInSeconds` of the job (for example 2 hours).

The stale status is computed when the data is read: no process has to set it. This is important, because the worker that must set a status is the one that crashed. When pg-boss retries the job, the new run sets the old row to `interrupted` and starts a new row.

**Endpoint `GET /admin/scrape-status`** (API process, `@Roles('admin')`, read-only, no parameters):

- It reads PostgreSQL only, so it works when the worker is down.
- It gives one item for each enabled site: the last run of the site in the current or last cycle. The list has 3 items in the MVP, so it needs no pagination (SEC-09.2 is for open lists; a history endpoint with pagination can come later).
- Each item: `site`, `state` (`idle`, `running`, `stale`, `done`, `failed`, `blocked`), `queriesDone`, `queriesTotal`, `currentQuery` (keyword only), `pages`, `found`, `newCount`, `startedAt`, `heartbeatAt`, `finishedAt`, `durationSeconds`, `errorKind`.
- The response also gives the cycle: `cycleId`, `startedAt`, `deadline`, and `cycleState` (`running`, `done`, `late`). `late` means the deadline of section 4.5 is past and a site run is not finished.
- The response has no stack traces, no SQL and no full error text (SEC-05.5 and SEC-10.1 of `docs/security.md`).

Example response:

```json
{
  "cycle": { "cycleId": 41, "startedAt": "2026-12-17T08:00:02Z", "deadline": "2026-12-17T08:50:00Z", "cycleState": "running" },
  "sites": [
    { "site": "djinni", "state": "running", "queriesDone": 7, "queriesTotal": 12, "currentQuery": "node.js", "heartbeatAt": "2026-12-17T08:21:40Z" },
    { "site": "dou", "state": "stale", "queriesDone": 3, "queriesTotal": 10, "currentQuery": "react", "heartbeatAt": "2026-12-17T08:09:12Z" },
    { "site": "happymonday", "state": "done", "queriesDone": 1, "queriesTotal": 1, "finishedAt": "2026-12-17T08:01:30Z" }
  ]
}
```

**Alert for a stale run.** A small pg-boss cron job (for example every 5 minutes, in the worker) runs the same stale check and sends `job.stale` through `AlertPort` (section 8), once for each run. If the whole worker is down, this cron does not run either; the outside check `cycle.missed` (section 8) covers that case.

**Later, not in the MVP:** an admin page in the front app that shows this endpoint, and an action to stop or restart the job of a site.

### 4.9 Worker logs and their history

The developer follows a running cycle in the live log of the worker container (`docker compose logs -f worker`). After an incident, the developer reads the log history of the worker. The status endpoint of section 4.8 stays for the checks when nobody watches the log.

**Decision: Docker logging only, no log code.** The worker writes to stdout, and Docker keeps the log. There is no file sink, no log volume and no rotation code in the app.

**Log format.** The back app already writes JSON lines when `LOG_FORMAT=json` (`createLogger()` in `apps/back/src/common/logging/`, change `261208-1522`): one JSON object for each entry, with level, pid, timestamp, context and message. The worker uses the same logger with `LOG_FORMAT=json`. The context is the site, and the message carries the IDs, so `jq` can filter the log:

| Event        | Level   | Fields in the entry                                                          |
| ------------ | ------- | ---------------------------------------------------------------------------- |
| Job start    | `log`   | `site`, `cycleId`, `runId`, `queriesTotal`                                   |
| Query start  | `log`   | `site`, `runId`, `queryId`, `keyword`, `index` (for example 7 of 12)         |
| Page         | `log`   | `site`, `queryId`, `page`, `status`, `ms`, `cards`, `new`                    |
| Query end    | `log`   | `site`, `queryId`, `pages`, `found`, `new`, `ms`                             |
| Retry        | `warn`  | `site`, `queryId`, `errorKind`, `attempt`, `delayMs`                         |
| Error, block | `error` | `site`, `queryId`, `errorKind`, short message, URL path with no query string |
| Job end      | `log`   | `site`, `runId`, `status`, `queriesDone`, `pages`, `found`, `new`, `ms`      |

The log has no request bodies, no cookies, no tokens and no HR contacts (SEC-10.6).

**Log driver of the worker: `journald`.** The server default is the `local` driver, 3 files of 10 MB for each container (`docs/server-setup.md` §4). The `local` and `json-file` drivers delete the log of a container when the container is removed, and each deploy removes the old worker container. The `journald` driver sends the log to the systemd journal of the host, so the history stays after a deploy. It needs no code and no volume. Docker keeps a local copy too (dual logging, Docker 20.10 and later), so `docker compose logs -f worker` still works.

Set the driver only for the worker in the compose file. The other containers keep the `local` driver:

```yaml
services:
  worker:
    environment:
      LOG_FORMAT: json
    logging:
      driver: journald
      options:
        tag: houndex-worker
```

**Retention.** journald limits the size and the age of the whole journal. Set the limits in a drop-in file, then run `systemctl restart systemd-journald`:

```ini
# /etc/systemd/journald.conf.d/houndex.conf
[Journal]
Storage=persistent
SystemMaxUse=1G
MaxRetentionSec=30day
```

The disk of the server has 30 GB, so 1 GB is about 3% of it. The journal also holds the system logs, so the worker history can be shorter than 30 days when the worker writes a lot. Check the use with `journalctl --disk-usage`.

**Reading the history after an incident** (the server time is UTC):

```bash
ssh houndex
journalctl -t houndex-worker -f -o cat                                         # live
journalctl -t houndex-worker --since "2026-12-17 08:00" --until "2026-12-17 09:00" -o cat
journalctl -t houndex-worker --since today -o cat | jq -c 'select(.level == "error")'
journalctl -t houndex-worker --since today -o cat | grep '"runId":412' | jq -c .
```

`-o cat` prints only the message, that is the JSON line of the worker.

**Other way, not chosen:** the app writes daily JSONL files through a file stream to a host volume, with rotation in code. It gives plain files, but it needs code and a volume.

## 5. Data flow

1. A user saves a search request (MVP-07). The system splits it into site queries, finds the existing ones by the hash of the normalized fields or makes new ones, and links them to the user (MVP-13). The exclusion words and the minimum salary stay in the user request and apply to the feed.
2. On schedule, the cycle job adds one job for each enabled site.
3. The site job takes the active site queries of its site one after another. For each site query: the adapter builds the request of a result page, `safeFetch()` sends it within the host limit, the classifier checks the response, the adapter parses the cards, zod checks each card, the adapter converts it to the common shape.
4. Stop rules: no next page; the page has only vacancies older than the relevance threshold (2 weeks); the whole page has only known vacancies with no update (after the first scrape); the next-page URL repeats (loop guard).
5. For a new `externalId` that is not in the database, the engine requests the vacancy page when the list has no full text and no HR email. The Happy Monday feed and maybe RSS do not need this.
6. Ingest in one transaction: write the site vacancy by the key (`site`, `externalId`) with `INSERT … ON CONFLICT`. For a known record, see section 5.1, level 1. Write the link "vacancy found by site query": the filter "keywords that found it" (MVP-09) and the digests need it.
7. Deduplication: for a new record, make the key and find the canonical vacancy, or make a new one (MVP-03). Section 5.1 gives the stages and checks.
8. Write the job totals to `scrape_run`.
9. A separate job builds the notification digest on its own schedule (MVP-11, MVP-12): it selects the new canonical vacancies that the site queries of the user found after the last digest, applies the exclusion words and the minimum salary, and sends them. The scraper sends nothing.
10. Freshness is computed when the feed is read, not stored: a vacancy is fresh when `coalesce(site_updated_at, published_at) > now() - interval '14 days'` (MVP-04). No job writes a "hidden" flag, so the flag can never be out of date. An index on `coalesce(site_updated_at, published_at)` keeps the feed query fast. The closing check of section 4.5 sets `closed` for vacancies with a user status. Old vacancies are never deleted (MVP-05).

**Main tables** (names are a draft, the spec gives the schema):

| Table                        | Content                                                                                                                                                                                                                                                        |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `site_query`                 | Site, normalized keyword, filters, hash (unique), active flag, time of the last scrape                                                                                                                                                                         |
| `user_site_query`            | Link between a user search request and a site query                                                                                                                                                                                                            |
| `scrape_cycle`, `scrape_run` | A scrape cycle, and the progress and totals of each site job: status, queries done and total, heartbeat, pages, HTTP requests, found, new, error class (section 4.8)                                                                                           |
| `scrape_run_query`           | One site query in a site job: status (`done`, `failed`), pages, found, new. The checkpoint of section 4.4                                                                                                                                                      |
| `vacancy_posting`            | A vacancy on one site: (`site`, `external_id`) unique, `url`, normalized fields, `raw`, `content_hash`, `published_at`, `site_updated_at`, `first_seen_at`, `last_seen_at`, `content_changed_at`, `checked_at`, status (`active`, `closed`), canonical vacancy |
| `vacancy`                    | Canonical vacancy after deduplication: dedup key (normal index, not unique), `last_seen_at` (the latest of its postings), "also published on"                                                                                                                  |
| `posting_match`              | Link between `vacancy_posting` and `site_query`: which query found it                                                                                                                                                                                          |
| `scrape_snapshot`            | A saved response for debugging: run, site, URL, status, response headers, gzipped body, error class, `created_at`. Section 6                                                                                                                                   |

Two tables for a vacancy (`vacancy_posting` and `vacancy`) make a merge reversible: when the deduplication is wrong, the link can be changed with no loss of site data.

### 5.1 Deduplication

Deduplication has two levels. Both run in ingest (section 5, steps 6 and 7).

**Level 1: the same vacancy on the same site** (`vacancy_posting`).

1. Make the `externalId` stable: for example, remove the query string of a DOU "hot" link (`?from=list_hot`).
2. Write the posting with `INSERT … ON CONFLICT (site, external_id)`. A unique index holds the key.
   - New key: insert the posting and go to level 2.
   - Known key: the vacancy is seen again. Level 2 does not run. Then:
     - Set `last_seen_at` of the posting and of its canonical vacancy to now. Fix 1 below needs the canonical `last_seen_at`.
     - Compare `content_hash` (a hash of the normalized scraped fields: title, company, salary, cities, description). When it is different, the site changed the vacancy: overwrite all scraped fields and `raw` with the new version and set `content_changed_at`. The latest version wins, so the user never sees an old description. Houndex does not keep old versions; when they are needed later, a history table can be added.
     - When the posting is `closed` and the site shows it again, set it back to `active`.
     - Fields of the user (statuses of MVP-10) are in other tables, so the overwrite does not touch them.
3. Write a `posting_match` row (posting and site query). Two keywords that find the same vacancy give one posting and two match rows.

**Level 2: the same vacancy on different sites** (`vacancy`, the canonical vacancy). It runs only for a new posting.

1. Normalize the company: lower case, trim, remove quotes and legal forms (ТОВ, ТзОВ, LLC, Inc). Normalize the title: lower case, one space between words.
2. Make the dedup key:
   - with a company: `named:<company>|<title>`;
   - with no company (anonymous): `anon:<title>|<publication date, Kyiv time>`.
3. Find a candidate canonical vacancy with the same key and with `last_seen_at` in the last 2 weeks (the relevance threshold of MVP-04). An older vacancy is not a candidate: a company that posts the same title again after months has a new vacancy (fix for reposts).
4. Anonymous key only: the candidate must have no posting from the same site. This is the condition "on different sites" of MVP-03. Two anonymous vacancies with the same title on the same day on one site are most likely two employers, so they stay apart.
5. Candidate found: link the posting to it ("also published on"). No candidate: make a new canonical vacancy and link the posting to it.

**Parallel jobs.** The site jobs run at the same time (section 4.4). The Djinni job and the DOU job can find the same vacancy in the same second. Then both do step 3, both find no candidate, and both make a canonical vacancy: a duplicate. The fix makes steps 3 to 5 run one at a time for each dedup key:

1. Start a transaction.
2. Take a PostgreSQL transaction lock on the key: `SELECT pg_advisory_xact_lock(hashtextextended(<dedup key>, 0))`. The lock is on the key, not on a table: jobs with other keys do not wait.
3. Do steps 3 to 5.
4. Commit. The commit frees the lock.

Example: the Djinni job takes the lock on `named:softserve|node.js developer` and makes the canonical vacancy. The DOU job asks for the same lock and waits a few milliseconds. When it gets the lock, the Djinni commit is done, so step 3 finds the new canonical vacancy and links the DOU posting to it.

**The dedup key has a normal index, not a unique index.** Two canonical vacancies with the same key are allowed: an old vacancy and a repost of it months later (fix 1), and two anonymous vacancies with the same title on the same day on one site. A unique index would refuse these valid rows with an error. The advisory lock prevents the real duplicates instead. The advisory lock works for both kinds of key, and nothing has to unlock it by hand: PostgreSQL frees it at commit, at rollback and when the connection drops. With Prisma, run the lock and the steps in one interactive `prisma.$transaction` with `$executeRaw` for the lock (SEC-10.4).

**Accepted limits of the MVP:**

- An anonymous posting and a named posting of the same vacancy are not merged: their keys are different.
- Titles must be equal after normalization. Similar titles ("Node.js Developer", "Node.JS Engineer") stay apart. A similarity check with `pg_trgm` comes after the MVP ("stricter deduplication").
- Deduplication runs only when a posting is new. A later title change does not move the posting. The two tables allow a link to be changed by hand.

## 6. Errors, retries and response check

| Class                      | Signs                                                                                                           | Retry                                                                 | Action                                                               | Alert                                      |
| -------------------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------ |
| Network and timeout        | Connection reset, DNS error, `TIMEOUT` from `safeFetch()`                                                       | Yes, 2–3 times with growing delay and jitter (for example 2, 8, 30 s) | After the retries the job fails, and the queue retries it once later | When the error share of a site is too high |
| Overload                   | `429`, `503`, `Retry-After` header                                                                              | Yes, after `Retry-After`                                              | Lower the rate of the site until the end of the cycle                | When it repeats for the whole cycle        |
| Site server error          | `500`, `502`, `504`                                                                                             | Yes, as network                                                       | As network                                                           | As network                                 |
| Block                      | `403`, a captcha or "Just a moment" page, `cf-mitigated` header, redirect to login                              | No                                                                    | Stop the site until the end of the cycle. Do not bypass              | Critical, at once                          |
| Result page not found      | `404` for a list request                                                                                        | No                                                                    | A request builder bug, or the site changed its URLs                  | Critical                                   |
| Vacancy not found          | `404` or a "вакансія закрита" marker on the vacancy page                                                        | No                                                                    | Not an error: the "closed" signal for MVP-04                         | No                                         |
| Layout changed             | `200`, but no list container; or more than 20% of cards fail the schema; or 0 cards with no empty-result marker | Once (for a cut response)                                             | The job fails, a page snapshot is saved for debugging                | Critical, once for each site in a cycle    |
| Empty result               | `200` and a "nothing found" marker                                                                              | No                                                                    | A normal result                                                      | No                                         |
| Wrong type or too large    | `RESPONSE_TOO_LARGE`, unexpected `Content-Type`                                                                 | No                                                                    | The job fails                                                        | Warning                                    |
| Our code or database error | Exception in the parse or the write                                                                             | No, at request level                                                  | The job fails, the queue retries it                                  | Critical when the retries do not help      |

Notes on the plan:

- A small response with status `200` usually means a block or an empty result, not a network failure. A retry does not help and adds load on the site. Check a response by positive signs: the list container is there, or the empty-result marker is there.
- Retries on two levels multiply: 3 request retries in a job and 3 job retries in the queue give up to 9 requests for one page. Set one retry budget for each site in a cycle.
- Check the cards one by one: one bad card does not fail the page, but count the share of bad cards.
- Scrape errors need their own type (for example `ScrapeError` with a `kind` field from the table). `CustomException` describes an HTTP response to a client, and a scrape error never goes to a client. `OutboundRequestError` of `safeFetch()` already has a `reason` (`TIMEOUT`, `HOST_NOT_ALLOWED` and others); the classifier maps it to a class.
- Log: Nest `Logger` in JSON with the site as context, one line for each page (`safeFetch()` already writes it), one line for each site query and one total line for each job (section 4.9). The success rate comes from `scrape_run`, not from the logs.

**Page snapshots.** When a response is classified as "layout changed" or "block", the engine saves it to the table `scrape_snapshot` in PostgreSQL: run, site, URL, status, response headers, gzipped body and error class. Rules:

- At most one snapshot for each site and error class in a cycle, so a broken site does not fill the table.
- The body is at most 5 MB before gzip (the limit of `safeFetch()`), and usually 20–100 KB after gzip.
- Headers are saved with no `Set-Cookie` and no `Cookie` values (SEC-10.6).
- The alert `parser.layout_changed` or `site.blocked` (section 8) gives the snapshot ID.
- The daily job at 03:00 (section 4.5) deletes snapshots older than 30 days.
- To read one, export `body` to a file and run `gunzip` (PostgreSQL has no built-in gzip function). A snapshot is also a ready fixture for the adapter tests (section 4.2).

## 7. Gaps of the plan and fixes

| #   | Plan item                                                   | Gap                                                                                                                                                  | Fix                                                                                                                                                                                                          |
| --- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | 1. Tools                                                    | Elasticsearch does not scrape. Playwright is mostly needed to pass anti-bot checks, which goes against the project position                          | HTTP request and a parse of HTML, XML or JSON. No Elasticsearch                                                                                                                                              |
| 2   | 2.1 Site list in `.env`                                     | `.env` cannot describe hosts, limits and parsing. SEC-08.1 needs the host list in one code file                                                      | `.env` only enables sites. Adapters, hosts and limits in code. Check at start                                                                                                                                |
| 3   | 2.1 The builder gets user input, keywords are hardcoded now | When the builder works per user, equal requests of different users run more than once (against MVP-13)                                               | The builder gets a site query. For tests: a seed script with test site queries instead of keywords in code                                                                                                   |
| 4   | 2.1 Request builder                                         | No rules for pagination and result depth                                                                                                             | Stop rules: date, known vacancies, loop guard (section 5, step 4). No hard request limit (section 4.4)                                                                                                       |
| 5   | 2.2 Retries only for network and timeout                    | No `429` with `Retry-After`, no `5xx`, no block. Retries on two levels multiply                                                                      | Error classes of section 6 and one retry budget                                                                                                                                                              |
| 6   | 2.2 "Small response: retry"                                 | A small `200` response is usually a block or an empty result; a retry does not help                                                                  | Check by positive signs, one retry only for a cut response                                                                                                                                                   |
| 7   | 2.2 Site data interface                                     | A result card has no full text and no HR email (MVP-05, MVP-09). Vacancy pages need requests                                                         | Vacancy page only for new records, paced by the interval of the site                                                                                                                                         |
| 8   | 2.3 One worker or job for each site                         | A long job: a failure in the middle, a long shutdown and the job expiration (15 minutes by default in pg-boss)                                       | Keep one job for each site. Add a checkpoint for each site query, `expireInSeconds` above the cycle time, `heartbeatSeconds`, a stop between pages and the stop rules for each site query (section 4.4)      |
| 9   | 2.3 Requests per minute                                     | `HostLimiter` keeps its state in process memory: with two processes the limit doubles                                                                | One worker process in the MVP. To scale: a shared limit in Redis (BullMQ) or in PostgreSQL                                                                                                                   |
| 10  | 2.4 Schedule                                                | A new user request waits up to 8 hours for the next cycle. Several app instances start the cycle twice                                               | Scrape a new site query at once. Cron in the queue with a singleton job                                                                                                                                      |
| 11  | 2.5 Simple site connection                                  | Not each site searches by keyword: the Happy Monday feed has only categories and `since`                                                             | Two adapter modes: `search` and `feed`                                                                                                                                                                       |
| 12  | 2.6 Common interface                                        | Relative dates and dates with no year, salaries in different forms, company names written in different ways                                          | Shared normalizers and the `raw` field to process again                                                                                                                                                      |
| 13  | 2.7 Deduplication                                           | Parallel jobs write the same vacancy at the same time. Several keywords find the same vacancy. A repost of an old title merges with a closed vacancy | `INSERT … ON CONFLICT` for postings, an advisory lock on the dedup key for canonical vacancies, candidates only from the last 2 weeks (section 5.1)                                                          |
| 14  | 2.8 The write starts notifications                          | A notification for each vacancy from the scraper: too many messages and coupled modules. The user sets the digest frequency (MVP-11, MVP-12)         | The scraper only writes data. A separate job builds the digest on a schedule                                                                                                                                 |
| 15  | MVP-04 "gone from the site"                                 | A vacancy can be missing from the result for other reasons: it moved deeper than the pages, the query changed, the site did not answer               | "Closed" only from a `404` or a marker on the vacancy page. Check only vacancies with a user status; for the others the 2-week threshold is enough. Keep `last_seen_at`                                      |
| 16  | 2.9 Critical errors                                         | A crashed process cannot report itself                                                                                                               | An outside check "the cycle finished by the deadline"                                                                                                                                                        |
| 17  | Tests                                                       | With no saved pages the parse cannot be tested without network, and a layout change shows only in production                                         | Page fixtures for each site and parse tests on them                                                                                                                                                          |
| 18  | Environment                                                 | The server IP decides if Cloudflare shows a challenge. Data-center IPs get it more often                                                             | Choose the hosting in week 1 and check all five sites from it                                                                                                                                                |
| 19  | Scraper identity                                            | The `User-Agent` of the scraper is not decided                                                                                                       | Decided (2026-12-17): the honest `User-Agent` `HoundexBot/<version> (+<bot page URL>)`. It works for Djinni, DOU and Happy Monday (section 12). The scraper does not change its `User-Agent` to pass a block |
| 20  | Legal aspects                                               | The MVP legal table said Happy Monday forbids collection, but the official feed allows aggregators with a link to the original                       | Done (2026-12-17): the Happy Monday adapter uses only the feed, and the MVP legal table is updated                                                                                                           |

## 8. Where to send critical errors

The admin Telegram channel is a separate work item. The scraper calls only the port `AlertPort.critical(event)`. Until the channel exists, the port writes the event to the log and to an event table. The table is an outbox, so an event is not lost when the process crashes. A second event of the same type for the same site in one cycle is not sent.

| Point in code                                                       | Event                                                                                                                              | Level               |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| Response classifier, class "block"                                  | `site.blocked`: site, status, cycle                                                                                                | Critical            |
| Engine, class "layout changed"                                      | `parser.layout_changed`: site, URL, page snapshot                                                                                  | Critical            |
| Engine, `404` on a result page                                      | `parser.list_not_found`: site, site query                                                                                          | Critical            |
| End of cycle                                                        | `cycle.degraded`: the success share of a site is below the threshold (for example 80%), or a site that usually has vacancies has 0 | Critical or warning |
| Queue: a job used all retries                                       | `job.dead`: queue, site query, last error                                                                                          | Critical            |
| Stale check (pg-boss cron every 5 minutes, section 4.8)             | `job.stale`: site, run, last `heartbeat_at`, queries done and total                                                                | Critical            |
| Outside check (cron on the server or a monitoring service)          | `cycle.missed`: the cycle did not start or did not finish by the deadline                                                          | Critical            |
| Process error handlers (`process-error-handlers.ts`, already there) | `process.crash`: unhandled exception of the worker                                                                                 | Critical            |
| Ingest                                                              | `ingest.failed`: database write error                                                                                              | Critical            |

## 9. Job queue comparison

| Option                                                         | Infrastructure                                                                                                                              | Schedule and retries                                                                           | Rate limit                                                                                            | For Houndex                                                                                                                                      |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| In-process cron (`@nestjs/schedule`) and a concurrency limiter | Nothing new                                                                                                                                 | Cron in code, retries written by hand                                                          | `HostLimiter`                                                                                         | Simplest, but jobs are lost on restart, there is no history and no retry, and two instances start the cycle twice. A fallback when time is short |
| pg-boss 12                                                     | PostgreSQL 13+, Node 22.12+                                                                                                                 | Cron and RRULE with a time zone. `retryLimit`, `retryDelay`, `retryBackoff`. Dead-letter queue | No "N jobs per minute" limit; queue policies and singleton jobs. `HostLimiter` gives the request rate | Recommended. No Redis. A job can be added in the same transaction as the data. No official NestJS module: write a small provider                 |
| BullMQ 6 and Redis                                             | Redis or Valkey. Since v6 a PostgreSQL backend exists, but the docs call Redis the most tested option, and PostgreSQL is 1.5–2 times slower | `upsertJobScheduler` with cron and time zone. `attempts` and `backoff`                         | `limiter { max, duration }` for each queue, shared by all workers. `worker.rateLimit()` for a `429`   | Better with several worker processes and high load. Official `@nestjs/bullmq` and the Bull Board panel. Costs a separate service                 |

## 10. Work order of the scraper stage

- **Week 1:** hosting and a check of the five sites from the server IP (done, section 12); tables `site_query`, `vacancy_posting`, `vacancy`, `scrape_run`; engine, classifier, retries, pg-boss, schedule; the Happy Monday adapter as the first test of the engine (the feed is the simplest).
- **Week 2:** DOU and Djinni (RSS or HTML after the check), fixtures, vacancy pages, date and salary normalizers.
- **Week 3:** alert points, a test run that measures the number of requests and the cycle time. Work.ua and Robota.ua are not in the MVP, so the rest of the week is a reserve.

Cross-site deduplication (MVP-03) is a separate stage in the MVP plan, but the unique key (`site`, `externalId`) and the `vacancy` table are needed already in the scraper stage.

## 11. Decisions on the open questions

All questions of this section are decided (2026-12-17):

- **`User-Agent`:** the honest `HoundexBot/<version> (+<bot page URL>)`. The test of section 12 used it, and Djinni, DOU and Happy Monday answer `200`. The scraper does not try other `User-Agent` values to pass a challenge: a response that needs another `User-Agent` is a block (section 6), and the project position does not allow a bypass.
- **Request limit:** no hard limit on requests to a site. Soft pacing controls the load (section 4.4, section 4.6).
- **Happy Monday:** only the official feed (section 2, section 12). The MVP document "Houndex MVP" (Google Drive) is updated: MVP-02, the load constraint and the legal table.
- **DOU:** the scraper uses the public RSS feeds of DOU with no consent request. The DOU rules (p. 2.5) forbid automated collection with no consent; the developer accepts this risk for a free, open-source project with few users. The honest `User-Agent` points to a page with the contact of the developer, so DOU can ask to stop. On such a request, the DOU adapter is turned off at once and the DOU vacancies are deleted. The MVP legal table records this decision.
- **Page snapshots:** saved in the table `scrape_snapshot` (section 6).

## 12. Test parsing results

The test run was done on 2026-12-15 from the production server (VPS in Warsaw, data-center IP, `docs/server-setup.md`). Keyword: "Node.js".

**Method.** `curl` on the server, one `GET` for each URL, 2 s between requests, `User-Agent: HoundexBot/0.1 (test run)`, no cookies, no challenge solving. The server has no Node.js yet, so the parse was done with the Python standard library on the saved responses. The adapters will use the same selectors with cheerio and fast-xml-parser.

### 12.1 Responses

| Site         | Request                                                  | Status | Time   | Result                                                                                                     |
| ------------ | -------------------------------------------------------- | ------ | ------ | ---------------------------------------------------------------------------------------------------------- |
| Djinni       | HTML `/jobs/?primary_keyword=Node.js`                    | `200`  | 0.26 s | 15 cards. The page has one JSON-LD `JobPosting` object for each card                                       |
| Djinni       | RSS `/jobs/rss/?primary_keyword=Node.js`                 | `200`  | 0.19 s | 29 items                                                                                                   |
| DOU          | HTML `/vacancies/?category=Node.js`                      | `200`  | 0.15 s | 20 cards. Cloudflare is in front, no challenge                                                             |
| DOU          | RSS `/vacancies/feeds/?category=Node.js`                 | `200`  | 0.10 s | 25 items                                                                                                   |
| Work.ua      | HTML `/jobs-node.js/`                                    | `403`  | 0.05 s | **Block.** Cloudflare managed challenge: header `cf-mitigated: challenge`, "Enable JavaScript and cookies" |
| Happy Monday | Feed `/jobs-feed.json?per_page=20`                       | `200`  | 4.3 s  | `meta.total` = 1252 (all categories). The response is not cached on the first request                      |
| Happy Monday | Feed `/jobs-feed.json?category=node-js&per_page=20`      | `200`  | 0.43 s | `meta.total` = 6. The `category` parameter takes the slug from `/jobs-feed-categories.json`                |
| Robota.ua    | HTML `/zapros/node.js/ukraine`                           | `403`  | 0.05 s | **Block.** Cloudflare managed challenge ("Just a moment...", `cf-mitigated: challenge`)                    |
| Robota.ua    | JSON API `api.robota.ua/vacancy/search?keyWords=node.js` | `403`  | 0.05 s | **Block.** The same challenge                                                                              |

### 12.2 Parsed vacancies (examples)

Djinni (JSON-LD of the HTML page):

| Title                                              | Company       | Salary                  | Location      | Published  |
| -------------------------------------------------- | ------------- | ----------------------- | ------------- | ---------- |
| Senior Typescript/Kotlin (BE) Engineer             | DashDevs      | level `$$$$` (no range) | `TELECOMMUTE` | 2026-12-14 |
| Senior Backend Engineer (Node.js, Terraform, …)    | DOIT Software | level `$$$$`            | `TELECOMMUTE` | 2026-12-09 |
| Node.js / Electron Developer (Desktop Application) | Par Soft      | 1300–1500 USD           | `TELECOMMUTE` | 2026-12-09 |

DOU (HTML card; RSS gives the same vacancies):

| Title                                  | Company               | Salary    | City                     | Date (card)  |
| -------------------------------------- | --------------------- | --------- | ------------------------ | ------------ |
| Full-Stack Software Engineer (…)       | 1-й Окремий Центр БпС | від $1200 | Дніпропетровська область | 17 листопада |
| Node.js / AI Engineer                  | Data Science UA       | —         | віддалено                | 11 грудня    |
| Full Stack developer (Node.JS + React) | YALP GAMES            | —         | Київ                     | 11 грудня    |

Happy Monday (feed, category `node-js`):

| Title                           | Company | Salary | City and format | Published  |
| ------------------------------- | ------- | ------ | --------------- | ---------- |
| Senior Node.js Engineer         | Avenga  | —      | —               | 2026-12-01 |
| Senior Node.js Backend Engineer | N-iX    | —      | remote          | 2026-11-13 |
| Node.js Developer               | Tranzzo | —      | Київ, remote    | 2026-11-10 |

### 12.3 Findings for each site

- **Djinni.** Use the JSON-LD of the HTML page. Each `JobPosting` has `identifier` (the vacancy ID), `title`, `hiringOrganization.name`, `url`, `datePosted` (exact, with no time zone: read it as Kyiv time), `validThrough`, `jobLocationType`, `experienceRequirements.monthsOfExperience` and the full `description`. `baseSalary` is there only when the vacancy has an exact salary (2 of 15). Other cards show only a salary level (`$` to `$$$$`) in the HTML. RSS gives 29 items with the full text and the exact date, but no company and no salary field. No HR email was found in the text.
- **DOU.** HTML and RSS both work. RSS is better: 25 items against 20 cards, the exact `pubDate` with the time zone, the full text, and the title in the form "`<title>` в `<company>`, `<salary>`, `<cities>`" (salary only when given). The first HTML card can be a paid "hot" card (`?from=list_hot`) with an old date: remove the query string for the `externalId`, and do not use this card in the date stop rule. The HTML date has no year ("11 грудня").
- **Work.ua.** New result: Cloudflare shows a managed challenge to the server IP. The check of section 2 did not see it, because it was not done from the server. Per the project position, the challenge is not bypassed, so Work.ua cannot be connected from this server for now.
- **Happy Monday.** The feed works as documented. `salary` is an object `{ type, currency, min, max }` with strings (for example `{ "type": "monthly", "currency": "uah", "min": "80000", "max": "100000" }`), and only 7 of 20 vacancies have it. `cities` can be empty and can hold cities outside Ukraine. The response has `cache-control: public, max-age=300`. No `X-RateLimit` headers were seen.
- **Robota.ua.** The challenge is confirmed on the site and on `api.robota.ua`.

### 12.4 Conclusions

1. Three of five sites work with a plain HTTP request from the server: Djinni (HTML with JSON-LD), DOU (RSS) and Happy Monday (feed). They need no browser. This confirms section 1, result 1, for these sites.
2. Work.ua and Robota.ua send a Cloudflare managed challenge (`403`, `cf-mitigated: challenge`) to the data-center IP. Classify this response as "block" (section 6). Decision (2026-12-15): these sites are removed from the MVP. They can come back after the MVP only through a legal way: an official API or a partner feed from the site, or a written permission and an allowlist of the server IP.
3. The challenge can depend on the `User-Agent`. The test used only the honest bot name. The `User-Agent` decision (section 11) does not change the rule: a challenge is never bypassed.
4. Save the test responses as adapter fixtures (section 4.2). The responses of this run are on the server in `~/houndex-scrape-test/`.

## 13. Sources

- Happy Monday: [feed docs](https://happymonday.ua/developers/job-feed), [category dictionary](https://happymonday.ua/jobs-feed-categories.json).
- Djinni: [result page](https://djinni.co/jobs/?primary_keyword=JavaScript), [RSS](https://djinni.co/jobs/rss/?primary_keyword=JavaScript), [robots.txt](https://djinni.co/robots.txt).
- DOU: [result page](https://jobs.dou.ua/vacancies/?category=Front%20End), [RSS](https://jobs.dou.ua/vacancies/feeds/?category=Front%20End), [robots.txt](https://jobs.dou.ua/robots.txt), ["more vacancies" request](https://qna.habr.com/q/792305).
- Work.ua: [result page](https://www.work.ua/jobs-react/), [robots.txt](https://www.work.ua/robots.txt).
- Robota.ua: [result page](https://robota.ua/zapros/react/ukraine), [robots.txt](https://robota.ua/robots.txt), Cloudflare challenge report: [Apify, studio-amba/robota-ua-scraper](https://apify.com/studio-amba/robota-ua-scraper), JSON API: [Vacancy Scraper UA plugin](https://wordpress.org/plugins/vacancy-scraper-ua/).
- pg-boss: [github.com/timgit/pg-boss](https://github.com/timgit/pg-boss); queue comparison: [pkgpulse.com](https://www.pkgpulse.com/guides/bullmq-vs-bee-queue-vs-pg-boss-job-queues-nodejs-2026).
- BullMQ: [rate limiting](https://docs.bullmq.io/guide/rate-limiting), [PostgreSQL backend](https://docs.bullmq.io/guide/postgresql).
- Playwright and cheerio: [blog.apify.com](https://blog.apify.com/switching-from-playwright-to-cheerio/).
- PostgreSQL instead of Elasticsearch: [prisma.io](https://www.prisma.io/blog/you-dont-need-elasticsearch-postgres-already-has-full-text-search), [Prisma 7 full-text search](https://www.prisma.io/docs/orm/v7/prisma-client/queries/full-text-search).
