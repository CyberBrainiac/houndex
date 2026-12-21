# Design — 261217-1330 Scrape response classes, retries and snapshots

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                                                                                                                          | Reason                                                                                                                                                                      |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SE1 | NEW class `ScrapeError extends Error` with a `kind` from §2. It is not a `CustomException`. It can hold the `response` for the snapshot; this field is not enumerable, so pg-boss and the logs do not copy the cookies and the body.                                                                                                                              | A scrape error never goes to a client. The run log (change `261217-1325`, SR9) reads `kind` into `error_kind`.                                                              |
| SE2 | NEW function `classifyResponse(response, expect)` (§3). `expect` has `kind` (`list` or `detail`), the allowed `contentTypes` and an optional `detectBlock(response)` of the adapter. The result is `ok`, `notFound` (detail only) or a `ScrapeError`. The checks run in the order of §3; the first match wins.                                                    | One place knows the signs of a block, an overload and a server error for all sites. The order puts the block first, so a `403` page with a captcha is never retried.        |
| SE3 | NEW function `toScrapeError(error, signal?)` changes an error of `safeFetch()` to a `ScrapeError` (§4). `signal` is the run signal: its abort reason and a `ScrapeError` come back with no change.                                                                                                                                                                | The classifier needs one error type. `OutboundRequestError.reason` already tells the cause.                                                                                 |
| SE4 | NEW class `ScrapeFetcher`, one for each run of a site job. `fetch(request, expect)` calls `safeFetch()`, classifies the response and retries: `network` and `server` after 2 s, 8 s and 30 s with ±20% jitter; `overload` after `Retry-After` (default 60 s, at most 300 s), at most 3 times for one request. The waits use `wait(ms, signal)` of `@repo/shared`. | The values of `docs/scraper-architecture.md` §8.1. The signal stops a wait at once on `SIGTERM`.                                                                            |
| SE5 | Retry budget: one `ScrapeFetcher` allows 20 retries in all. When the budget is empty, the next retryable error is thrown at once.                                                                                                                                                                                                                                 | Request retries and job retries multiply (§8.1 of the architecture page). The budget caps the extra load on a site that has a problem.                                      |
| SE6 | Pace: after an `overload`, `ScrapeFetcher` adds an extra delay before each later request of the run. The first `overload` sets it to 2 s; each next one doubles it, up to 30 s. A retry waits the longer of its own wait and the pace.                                                                                                                            | The interval of `HostLimiter` is fixed. The site said that it is overloaded, so the scraper slows down until the end of the run.                                            |
| SE7 | NEW table `scrape_snapshot` (§5) and NEW `SnapshotService.save(run, response, kind)`. It saves only the kinds `block` and `layout`. It saves at most one snapshot for each cycle (or each run with no cycle), site and kind, and returns the ID of the snapshot or of the earlier one. The body is gzipped. The headers lose `set-cookie` and `cookie`.           | A saved page shows what changed on the site and is a ready test fixture. The limit keeps a broken site from filling the table. Cookies are secrets of a session (SEC-10.6). |

## 2. Kinds of `ScrapeError`

| Kind             | Retry in the run         | Run end (change `261217-1325`)      |
| ---------------- | ------------------------ | ----------------------------------- |
| `network`        | Yes (SE4)                | `failed`, the queue retries the job |
| `server`         | Yes (SE4)                | `failed`, the queue retries the job |
| `overload`       | Yes, after `Retry-After` | `failed`, the queue retries the job |
| `block`          | No                       | `blocked`, no job retry             |
| `list-not-found` | No                       | `failed`                            |
| `layout`         | Once, in the engine      | `failed`                            |
| `type`           | No                       | `failed`                            |
| `unexpected`     | No                       | `failed`                            |
| `internal`       | No                       | `failed`                            |

`notFound` of a vacancy page and an empty result are not errors.

## 3. Order of the checks of `classifyResponse()`

| #   | Check                                                                                                                                                                                                 | Result                                    |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| 1   | Status `403`; or a `cf-mitigated` header; or the body has `Just a moment...`, `cf-chl-` or `Enable JavaScript and cookies to continue`; or the final URL path has `login`; or `detectBlock()` is true | `block`                                   |
| 2   | Status `429` or `503`                                                                                                                                                                                 | `overload` with the wait of `Retry-After` |
| 3   | Status `500`, `502` or `504`                                                                                                                                                                          | `server`                                  |
| 4   | Status `404` or `410`, and `expect.kind` is `detail`                                                                                                                                                  | `notFound`                                |
| 5   | Status `404` or `410`, and `expect.kind` is `list`                                                                                                                                                    | `list-not-found`                          |
| 6   | Another status that is not `2xx`                                                                                                                                                                      | `unexpected`                              |
| 7   | The media type of `Content-Type` is not in `expect.contentTypes`                                                                                                                                      | `type`                                    |
| 8   | Else                                                                                                                                                                                                  | `ok`                                      |

The body checks of row 1 read only the first 16 KB of the body.

## 4. Errors of `safeFetch()`

| Error                                                                                                             | Kind                                          |
| ----------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `OutboundRequestError` with `TIMEOUT` or `INVALID_RESPONSE`                                                       | `network`                                     |
| `OutboundRequestError` with `RESPONSE_TOO_LARGE`                                                                  | `type`                                        |
| `OutboundRequestError` with `HOST_NOT_ALLOWED`, `PROTOCOL_NOT_ALLOWED`, `PRIVATE_ADDRESS` or `TOO_MANY_REDIRECTS` | `unexpected`                                  |
| An error with a `code` of Node.js (for example `ECONNRESET`, `ENOTFOUND`, `ETIMEDOUT`)                            | `network`                                     |
| An abort of the signal of the run                                                                                 | The abort reason is thrown again, not changed |
| Another error                                                                                                     | `internal`                                    |

## 5. Table `scrape_snapshot`

| Column       | Type            | Rule                                              |
| ------------ | --------------- | ------------------------------------------------- |
| `id`         | `integer`       | Primary key                                       |
| `run_id`     | `integer`       | Foreign key to `scrape_run`, `ON DELETE SET NULL` |
| `cycle_id`   | `integer`       | Null for a query run                              |
| `site`       | enum `Site`     | Not null                                          |
| `url`        | `varchar(2000)` | The final URL                                     |
| `status`     | `integer`       | HTTP status                                       |
| `headers`    | `jsonb`         | No `set-cookie`, no `cookie`                      |
| `body`       | `bytea`         | gzip                                              |
| `error_kind` | `varchar(40)`   | `block` or `layout`                               |
| `created_at` | `timestamptz`   | Not null, default `now()`                         |

Unique index `(cycle_id, site, error_kind) WHERE cycle_id IS NOT NULL`, and `(run_id, error_kind) WHERE cycle_id IS NULL`. Index `(created_at)` for the deletion after 30 days (a later change).
