# Design — 261223-1515 Front pages on the real API

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                                                      | Reason                                                                                                                                                            |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RA1 | The data functions keep their names and parameters. Their bodies call `api` (section 2).                                                                                                                                                                                                      | The components, the query keys and the error messages stay the same.                                                                                              |
| RA2 | The front app imports `SearchRequest`, `SEARCH_REQUEST_LIMITS`, `Vacancy`, `VacancyDetails`, `VacancySalary`, `VACANCY_STATUSES`, `ChosenStatus`, `APPLICATION_STATUSES` and `ScrapeStatus` from `@repo/shared`. It deletes its own copies. The labels of the statuses stay in the front app. | A change of a field in the back app then breaks the type check of the front app, not the page.                                                                    |
| RA3 | The form saves the 3 fields that it shows. An edit adds the `siteFilters` of the loaded search request to the body. A new search request has `siteFilters: []`.                                                                                                                               | `PUT /search-requests/:id` replaces all fields, and a missing list is an empty list (change `261223-0914`, SA9). The form has no fields for the site filters yet. |
| RA4 | `listApplications()` reads the pages of 100 one after another, until it has `total` items or an empty page.                                                                                                                                                                                   | The page groups the applications by status, so it needs all of them.                                                                                              |
| RA5 | `salaryText()` adds ` per year` or ` per hour`. A salary for a month has no addition.                                                                                                                                                                                                         | The filter counts in USD for a month, but the card shows the salary as the site shows it.                                                                         |
| RA6 | NEW `siteName(site)` gives the name of the site, or its ID when the front app has no name for it.                                                                                                                                                                                             | `site` is a text in the API. A new site of the scraper then shows its ID and does not break the page.                                                             |
| RA7 | The filter logic and the demo rates of `vacancies.api.ts` go to `createMockBackApp()`.                                                                                                                                                                                                        | The front app does not filter now. The examples of the specs keep their data.                                                                                     |
| RA8 | The demo store keeps only `notificationSettings` and `agentTokens`. The notice goes from the layout to the 2 pages with this data.                                                                                                                                                            | The back app has no endpoints for them (`docs/user-data-architecture.md` §7).                                                                                     |

## 2. Data functions

| Data function                                               | Request                                          | Result            |
| ----------------------------------------------------------- | ------------------------------------------------ | ----------------- |
| `listSearchRequests()`                                      | `GET /search-requests`                           | `SearchRequest[]` |
| `getSearchRequest(id)`                                      | `GET /search-requests/:id`                       | `SearchRequest`   |
| `createSearchRequest(input)`                                | `POST /search-requests`                          | `SearchRequest`   |
| `updateSearchRequest(id, input)`                            | `PUT /search-requests/:id`                       | `SearchRequest`   |
| `deleteSearchRequest(id)`                                   | `DELETE /search-requests/:id`                    | nothing           |
| `listVacancies({ take, skip, status, minSalary, keyword })` | `GET /vacancies` with the values as the query    | `VacancyPage`     |
| `getVacancy(id)`                                            | `GET /vacancies/:id`                             | `VacancyDetails`  |
| `setVacancyStatus(id, status)`                              | `PUT /vacancies/:id/status` with `{ status }`    | nothing           |
| `listApplications()`                                        | `GET /applications?take=100&skip=<number>` (RA4) | `Vacancy[]`       |
| `deleteAccount()`                                           | `DELETE /me`                                     | nothing           |
| `getScrapeStatus()`                                         | `GET /admin/scrape-status`                       | `ScrapeStatus`    |

A read gives the `signal` of React Query to `api`.

## 3. Not in this change

- Fields for the site filters in the form (`GET /site-filters`).
- `foundBy` on the page of a vacancy.
