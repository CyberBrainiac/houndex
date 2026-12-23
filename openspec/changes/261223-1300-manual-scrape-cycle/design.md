# Design — 261223-1300 Manual start of a scrape cycle

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                           | Reason                                                                                                                                                                                                                     |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| MC1 | NEW `POST /admin/scrape-cycles` with `@Roles('admin')`. It takes no parameters and no body. In development, the token of change `261223-1259` gives the admin session.                                             | One cycle sends many requests to the sites. An endpoint for each customer lets a person overload a site, and the site can block us.                                                                                        |
| MC2 | The response is `202 Accepted` with `{ cycleId, sites }`. `sites` has the sites that got a job. The type stays in the back app.                                                                                    | The cycle runs 20–40 minutes in the worker, so the response cannot wait for the end. `GET /admin/scrape-status` shows the progress. An empty `SCRAPER_SITES` gives an empty `sites`.                                       |
| MC3 | The scraper is busy when the queue of an enabled site has a job with the pg-boss state `created`, `retry` or `active`. A query job counts too. Then the endpoint returns `409 Conflict`.                           | pg-boss knows a job before its run starts and between two retries. The run log does not: a waiting job has no row. The jobs of a disabled site never run, so they do not count.                                            |
| MC4 | NEW error code `SCRAPE_IN_PROGRESS`: status 409, `retryable: false`, the message `A scrape is in progress. Start a new one after it ends.`                                                                         | `RESOURCE_ALREADY_EXISTS` is the code of 409 today, and its text is wrong here. The API layer must not repeat the request by itself: a scrape can run 40 minutes.                                                          |
| MC5 | A manual cycle has the start of the current minute as its `slot`, and `deadline_at` = `slot` + 50 minutes. When a cycle has this `slot`, the endpoint returns `409` as in MC3.                                     | A cycle job skips the site queries that its cycle has done. With the hour as the `slot`, a second start in the same hour does nothing. The unique index lets only one of two parallel requests make the row, with no lock. |
| MC6 | NEW `openCycle(prisma, slot, now)` and `sendCycleJobs(sender, sites, cycleId)` in `scrape-cycle.ts`. `ScrapeCycleJob` and NEW `ManualCycleService` use them. The API makes the row and sends the site jobs itself. | Both starts make the same row and the same jobs. A job in the queue `scrape-cycle` cannot give the ID of the cycle to the response.                                                                                        |
| MC7 | A scheduled cycle does not check for a manual cycle. Its site jobs wait in the queues of the sites until the jobs of the manual cycle end.                                                                         | MVP-04 needs a cycle at 10:00 and 18:00. Each queue runs one job at a time, so a site never gets two scrapes at once. The second scrape is short, because it stops at a page with only known vacancies.                    |
| MC8 | NEW `QueueSender.hasOpenJobs(queue)`. It calls `findJobs()` of pg-boss with `limit: 1` for each of the three states. The API queue starts pg-boss at its first use, as `send()` does.                              | `getQueueStats()` of pg-boss can give counts that are 60 seconds old, so a second request can pass the check.                                                                                                              |

`ScrapeCycleController` and `ManualCycleService` are in `app.module.ts`, next to `ScrapeRequestService`: `AppModule` holds the send-only queue.

## 2. First result for a new customer

A new customer does not call this endpoint. Change `261223-0914` (SA11) sends a query job for each new site query when the customer saves a search request. A query job waits in the queue when a scrape is in progress, so the customer gets no error. A manual cycle fills the database before the first customers come.

## 3. Flow

```mermaid
flowchart TD
  S(["POST /admin/scrape-cycles"]) --> A[["hasOpenJobs() for each enabled site"]]
  A --> Q{"open job found?"}
  Q -- "yes" --> X(["409 SCRAPE_IN_PROGRESS"])
  Q -- "no" --> B[["openCycle(): slot = start of the minute"]]
  B --> N{"slot exists?"}
  N -- "yes" --> X
  N -- "no" --> C[["sendCycleJobs() to each enabled site"]]
  C --> R(["202 with cycleId and sites"])
```

A failed `sendCycleJobs()` gives the usual error response, and the row stays with no site job or with a part of them. The next start in a later minute makes a new row. No code deletes the old one.

Two requests in two different minutes, for example at 12:00:59.9 and 12:01:00.1, can both pass the checks. The result is two cycles, one after another. This is harmless, so the endpoint has no lock.

## 4. Use in development

1. Start PostgreSQL, and pin the test site queries one time: `pnpm --filter back db:seed`.
2. Set `DEV_ADMIN_TOKEN` (`261223-1259-dev-admin-session/design.md` §2).
3. Start the back app: `pnpm dev`.
4. Start the worker in a second terminal: `pnpm --filter back dev:worker`.
5. Start a cycle:

```bash
curl -X POST http://localhost:3000/admin/scrape-cycles -H "Authorization: Bearer <token>"
```

6. Read the progress:

```bash
curl http://localhost:3000/admin/scrape-status -H "Authorization: Bearer <token>"
```

With no worker, the site jobs wait in the queues, and the next start returns `409`. The jobs run when the worker starts. `SCRAPER_SITES=dou` in `apps/back/.env` limits a test to one site.
