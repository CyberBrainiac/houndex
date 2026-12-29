# Design — 261229-1506 Ukrainian version of Djinni

## 1. Decisions

| ID  | Decision                                                                                                                                                        | Reason                                                                                                                                                                                                           |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DU1 | `DjinniAdapter.listRequest()` gives the header `accept-language: uk` with the URL. `RequestSpec` already has `headers`, and `ScrapeFetcher` already sends them. | Djinni chooses the language of the site from this header. With no header, the site is in English and hides the vacancies with a Ukrainian text. The Ukrainian version shows the vacancies of both languages.     |
| DU2 | The empty marker is one of two texts: `Немає вакансій за обраними фільтрами` or `No jobs found`.                                                                | The Ukrainian version has its own text. With only the English text, a keyword with no vacancy would be a layout change and would stop the whole site. The English text stays for a page that ignores the header. |
| DU3 | The adapter keeps the city names as the page gives them: `Київ` in place of `Kyiv`.                                                                             | DOU gives the city names in Ukrainian. The feed then shows one name for one city. No filter reads the city names of a posting.                                                                                   |
| DU4 | The change does not read the old pages again with a special step.                                                                                               | A page stops a known site query only when each card is unchanged. §2 shows that each page has new cards, so the first cycle reads all 14 days.                                                                   |

## 2. Check of the site

The search pages of 2026-12-29, up to the vacancies of 14 days ago. The scraper of today reads the English version.

| Keyword   | Pages of the Ukrainian version | Vacancies | Cards of each page that the English version does not have in its first 3 pages |
| --------- | ------------------------------ | --------- | ------------------------------------------------------------------------------ |
| `node.js` | 4                              | 60        | 8, 3, 6, 3 of 15                                                               |
| `qa`      | 6                              | 90        | 7, 13, 8, 10, 8, 9 of 15                                                       |

The two versions have the same page structure: one JSON-LD list with 15 items, the pagination `ul.pagination` and the same `identifier` of a vacancy. Only the names of the cities and the countries and the page texts are different.
