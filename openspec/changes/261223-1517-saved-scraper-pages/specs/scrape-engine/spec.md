# Delta for scrape-engine

Shared data of the examples:

- "Saved pages are on" means `NODE_ENV=development` and `SCRAPER_SAVE_PAGES=true`.

For the requirement "Files of the saved pages":

- The run is `{ id: 31, cycleId: null, site: 'djinni' }`. The test uses a temporary folder in place of `apps/back/scraped-pages/`.
- `page` is a response with the status `200`, the body `<html>1</html>`, the URL `https://djinni.co/jobs/?all_keywords=nestjs` and the headers `content-type: text/html; charset=utf-8` and `set-cookie: sid=secret`.

## ADDED Requirements

### Requirement: Saved pages of a run

When saved pages are on, the engine SHALL give each response of the run to `SavedPagesService.save()` with the run and the site query ID. This SHALL include the vacancy pages, the retries, the error responses and the blocks. When saved pages are off, the engine SHALL save no page.

#### Scenario: Each list page and vacancy page is saved

- **GIVEN** saved pages are on, page 1 has 1 card that needs its vacancy page, and page 1 is the last page
- **WHEN** the engine runs `query`
- **THEN** `save()` gets 2 calls: the list page and the vacancy page, each with the site query ID 1

#### Scenario: Retry and block are saved

- **GIVEN** saved pages are on, and `safeFetch()` gives `503`, and then `403`
- **WHEN** the engine runs `query`
- **THEN** `save()` gets the response `503`, and then the response `403`
- **AND** the result has the outcome `blocked`

#### Scenario: Failed write does not stop the run

- **GIVEN** saved pages are on, and the write of a file rejects with `ENOSPC`
- **WHEN** the engine runs `query`
- **THEN** the result has the outcome `done`
- **AND** the log has 1 warning for each page with no body and no URL query

### Requirement: Files of the saved pages

`SavedPagesService.save()` SHALL write the body to `<site>/run-<run ID>/<number>-<source>-<status>.<type>` and one line to `pages.jsonl` in the same folder. It SHALL NOT write a cookie. It SHALL write nothing when saved pages are off.

#### Scenario: Page is a file and a line

- **GIVEN** saved pages are on
- **WHEN** `save()` gets `page` for the site query 12
- **THEN** the file `djinni/run-31/001-q12-200.html` has `<html>1</html>`
- **AND** `djinni/run-31/pages.jsonl` has 1 line with `file`, `time`, `siteQueryId: 12`, the URL, `status: 200` and the content type
- **AND** no file has the text `secret` (SEC-10.6)

#### Scenario: Names of the next files

- **GIVEN** saved pages are on, and the run has 1 saved page
- **WHEN** `save()` gets the 3 pages of the table in this order
- **THEN** the new files have the names of the table

| Site query    | Content type          | Status | File                |
| ------------- | --------------------- | ------ | ------------------- |
| none (a feed) | `application/json`    | 200    | `002-feed-200.json` |
| 13            | `application/rss+xml` | 500    | `003-q13-500.xml`   |
| 13            | none                  | 200    | `004-q13-200.txt`   |

#### Scenario: Outside development saves nothing (SEC-10.6)

- **GIVEN** `NODE_ENV=production` and `SCRAPER_SAVE_PAGES=true`
- **WHEN** `save()` gets `page`
- **THEN** the folder has no file

#### Scenario: No variable saves nothing

- **GIVEN** `NODE_ENV=development` and no `SCRAPER_SAVE_PAGES`
- **WHEN** `save()` gets `page`
- **THEN** the folder has no file
