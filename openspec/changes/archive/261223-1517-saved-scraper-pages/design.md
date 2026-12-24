# Design — 261223-1517 Saved scraper pages

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                          | Reason                                                                                                                                  |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| PF1 | NEW env variable `SCRAPER_SAVE_PAGES`: `true` or no value. It has an effect only with `NODE_ENV=development`.                                                                                                                                                     | The developer turns it on for the first runs and off later. The disk of the server has 30 GB, so a forgotten variable must not fill it. |
| PF2 | The folder is `scraped-pages/<site>/run-<run ID>/` in `apps/back/`. `.gitignore` and `.dockerignore` have it.                                                                                                                                                     | One run is one folder, so two runs are easy to compare. The pages can have HR contacts, so they must not go to Git or to an image.      |
| PF3 | The file name is `<number>-<source>-<status>.<type>`, for example `003-q12-200.html`. The number counts the responses of the run. The source is `q` and the site query ID, or `feed`. The type is `html`, `xml`, `json` or `txt`, from the header `content-type`. | The files sort in the order of the requests. The name has only numbers and fixed words, so no outside data can change the path.         |
| PF4 | Each run folder has `pages.jsonl` with one JSON line for each file: `file`, `time`, `siteQueryId`, `url`, `status`, `contentType`.                                                                                                                                | The file has only the body. The URL shows the keyword and the site keys of the request.                                                 |
| PF5 | `EngineSession` gives `ScrapeFetcher` a `fetch` function that calls `safeFetch()` and then `SavedPagesService.save()`.                                                                                                                                            | This place gets each response: list pages, vacancy pages, retries, errors and blocks.                                                   |
| PF6 | The body is saved with no change. Request and response headers are not saved, except `content-type`.                                                                                                                                                              | A changed page is not a good fixture. Headers can have cookies (SEC-10.6).                                                              |
| PF7 | A failed write gives one warning in the log, and the run continues.                                                                                                                                                                                               | The debug files must not stop the scraper.                                                                                              |
| PF8 | Houndex does not delete the files. The developer deletes the folder.                                                                                                                                                                                              | The files are examples that the developer wants to keep for some time.                                                                  |

## 2. Example

```
apps/back/scraped-pages/
└── djinni/
    └── run-31/
        ├── 001-q12-200.html
        ├── 002-q12-200.html
        ├── 003-q13-403.html
        └── pages.jsonl
```

A line of `pages.jsonl`:

```json
{"file":"001-q12-200.html","time":"2026-12-23T12:00:03.120Z","siteQueryId":12,"url":"https://djinni.co/jobs/?all_keywords=nestjs","status":200,"contentType":"text/html; charset=utf-8"}
```
