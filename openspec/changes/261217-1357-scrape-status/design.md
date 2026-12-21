# Design — 261217-1357 Scrape status endpoint and stale check

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Reason                                                                                                                                                                                    |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ST1 | NEW `ScrapeStatusController` in the API: `GET /admin/scrape-status`, `@Roles('admin')`, no parameters. NEW `ScrapeStatusService` reads only PostgreSQL.                                                                                                                                                                                                                                                                                                                                                                                              | The endpoint works when the worker is down (`docs/scraper-architecture.md` §5.4). The role check and the error filter exist (SEC-01.4, SEC-05.5).                                         |
| ST2 | The response `data` is `ScrapeStatus` (NEW interface in `@repo/shared`, §2): the last cycle, and one item for each enabled site of `SCRAPER_SITES`, in the order of `SCRAPER_SITES`. The back app reads `SCRAPER_SITES` with `parseEnv()`, so it needs the value of the worker. `site` is a `string` in `@repo/shared`: the package has no Prisma enum.                                                                                                                                                                                              | A later admin page of the front app reads the same type. One item for each site needs no pagination.                                                                                      |
| ST3 | The item of a site is the run of the site with the latest `started_at` (then the largest ID), of any kind. A site with no run has the state `idle` and `null` fields.                                                                                                                                                                                                                                                                                                                                                                                | The developer wants to see what the site does now, also a query run.                                                                                                                      |
| ST4 | NEW `run-state.ts` with `STALE_AFTER_SECONDS` = 180 and `isStale(run, now)`: the run is `running`, and `heartbeat_at` is older than 180 s or `started_at` is older than 7200 s (`expireInSeconds` of change `261217-1325`, SR4; NEW constant `SITE_EXPIRE_SECONDS` in `scrape-queues.ts` gives the number to both). The state of the item is `stale` for such a run, else the `status` of the run (`running`, `done`, `failed`, `blocked` or `interrupted`).                                                                                         | Three heartbeat intervals of 60 s. The stale state is computed on read, because the worker that must write it is the one that stopped. One function for the endpoint and the stale check. |
| ST5 | The last cycle is the `scrape_cycle` row with the latest `slot`. Its state: `done` when each enabled site has a run of the cycle with the status `done` or `blocked`; else `late` when now is after `deadline_at`; else `running`. With no cycle row, `cycle` is `null`.                                                                                                                                                                                                                                                                             | A `failed` run can still get a retry, so it does not end the cycle. `late` is the sign that a person must look.                                                                           |
| ST6 | The response has `errorKind` and no `error_message`, no stack, no SQL and no job ID. `currentQuery` is the keyword only.                                                                                                                                                                                                                                                                                                                                                                                                                             | SEC-05.5, SEC-10.1.                                                                                                                                                                       |
| ST7 | NEW `StaleCheckJob` in the worker (`apps/back/src/scrape/stale-check.job.ts`, with the other jobs): queue `scrape-stale-check`, schedule `*/5 * * * *`, options `{ retryLimit: 0 }`. It reads the `running` runs, keeps the ones that `isStale()` gives, and sends `job.stale` (`critical`, NEW value of `AlertType`) for each one through `ALERT_PORT` (change `261217-1355`), with `details` `{ queriesDone, queriesTotal, heartbeatAt }` (`heartbeatAt` as ISO text). The outbox sends one event for each site in a cycle, or for each query run. | `docs/scraper-architecture.md` §9. The job does not change the run: the next retry of the site job sets it to `interrupted` (change `261217-1325`, SR6).                                  |

## 2. Response

```json
{
  "success": true,
  "statusCode": 200,
  "data": {
    "cycle": { "id": 12, "startedAt": "2026-12-17T08:00:00.000Z", "deadlineAt": "2026-12-17T08:50:00.000Z", "state": "running" },
    "sites": [
      {
        "site": "djinni",
        "state": "running",
        "runId": 40,
        "kind": "cycle",
        "queriesDone": 7,
        "queriesTotal": 12,
        "currentQuery": "node.js",
        "pages": 15,
        "found": 180,
        "newCount": 9,
        "startedAt": "2026-12-17T08:00:05.000Z",
        "heartbeatAt": "2026-12-17T08:21:40.000Z",
        "finishedAt": null,
        "durationSeconds": 1295,
        "errorKind": null
      }
    ]
  }
}
```

`durationSeconds` is `finishedAt − startedAt`, or `now − startedAt` for a run with no `finishedAt`, in whole seconds (rounded down, never below 0). The times are ISO texts in UTC. The type of `cycle` is `ScrapeCycleStatus`.
