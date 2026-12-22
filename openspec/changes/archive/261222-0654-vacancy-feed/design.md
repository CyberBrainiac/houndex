# Design — 261222-0654 Vacancy feed page

This file gives the decisions (§1), the shapes of the code (§2), the texts (§3) and the items for later (§4).

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                   | Reason                                                                                                                                             |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| VF1 | The page `/vacancies` is a Server Component: it reads `searchParams`, calls the guard and gives the filters as props to the Client Component `VacancyFeed`. The query key is `['vacancies', filters]`.                     | Each change of the filters is a visit, so the guard runs again. The feed needs no `useSearchParams()`.                                             |
| VF2 | The address holds the filters: `status`, `minSalary`, `keyword` and `page`. `parseFeedFilters()` reads them and ignores a wrong value. `feedPath(filters)` writes them with no empty value.                                | The person can keep or send a link. A wrong link still shows a list. The guard gets `feedPath(filters)`, so the sign-in opens the same list again. |
| VF3 | The filter form is `<Form action="/vacancies">` of `next/form`. It has no field `page`.                                                                                                                                    | It is a `GET` form with a client navigation and no own code. A new filter starts on page 1.                                                        |
| VF4 | With no status filter, the feed shows each status except `not_interested`. The filter `not_interested` shows them. A closed vacancy is never in the feed.                                                                  | MVP-10 and MVP-04. The customer can find a vacancy that they hid by mistake.                                                                       |
| VF5 | A page of the feed has 20 vacancies. The data function gets `take` and `skip` and gives `{ items, total }`.                                                                                                                | The same fields as `PageQueryDto` of the back app (SEC-09.2).                                                                                      |
| VF6 | The demo data function does the filters of the search requests: a keyword of the request, no excluded word in the title, and the minimum salary. It compares the highest amount of a salary in USD, with fixed demo rates. | The template reacts to the search requests, as the product does. The back change decides the real source of the rates.                             |
| VF7 | A link to a site goes through `safeHttpUrl()` and has `target="_blank"` and `rel="noopener noreferrer"`. A URL that is not safe shows only the name of the site.                                                           | A URL of a site is outside data (SEC-03.6).                                                                                                        |
| VF8 | NEW helpers `formatKyivDate(iso)` and `formatKyivDateTime(iso)` in `@repo/shared` use `Intl.DateTimeFormat` with `en-GB` and `Europe/Kyiv`.                                                                                | The search times of Houndex are Kyiv times. One time zone gives the same text on each device.                                                      |
| VF9 | The statuses are `new`, `viewed`, `applied`, `interview`, `rejected` and `not_interested`. A vacancy with no action of the customer is `new`.                                                                              | MVP-10. One field needs no `null` case.                                                                                                            |

## 2. Shapes

```ts
// apps/front/src/features/vacancies/vacancy.ts
export type VacancyStatus =
  'new' | 'viewed' | 'applied' | 'interview' | 'rejected' | 'not_interested';

export interface VacancySource {
  site: 'djinni' | 'dou' | 'happymonday';
  url: string;
}

export interface VacancySalary {
  min: number | null;
  max: number | null;
  currency: SalaryCurrency; // of @repo/shared
}

export interface Vacancy {
  id: number;
  title: string;
  companyName: string | null; // null: an anonymous vacancy
  salary: VacancySalary | null;
  cities: string[];
  remote: boolean | null;
  keywords: string[]; // the keywords that found the vacancy
  sources: VacancySource[]; // one or more
  publishedAt: string; // ISO text in UTC
  lastCheckedAt: string;
  closed: boolean;
  status: VacancyStatus;
}

// apps/front/src/features/vacancies/feed-filters.ts
export interface FeedFilters {
  status?: VacancyStatus;
  minSalary?: number; // USD, 1–1000000
  keyword?: string; // 1–60 characters
  page: number; // 1–1000, default 1
}
export function parseFeedFilters(
  query: Record<string, string | string[] | undefined>,
): FeedFilters;
export function feedPath(filters: Partial<FeedFilters>): string;

// apps/front/src/features/vacancies/vacancies.api.ts
export interface VacancyQuery extends Omit<FeedFilters, 'page'> {
  take: number;
  skip: number;
}
export function listVacancies(
  query: VacancyQuery,
  options?: { signal?: AbortSignal },
): Promise<{ items: Vacancy[]; total: number }>;
```

| Component        | File in `features/vacancies/` | Job                                                                                                       |
| ---------------- | ----------------------------- | --------------------------------------------------------------------------------------------------------- |
| `VacancyFeed`    | `vacancy-feed.tsx`            | The query, the loading, error and empty states, the number of results, the page links                     |
| `FeedFilterForm` | `feed-filter-form.tsx`        | The 3 filters. The options of `Keyword` are the keywords of all search requests.                          |
| `VacancyCard`    | `vacancy-card.tsx`            | One vacancy as an `article`                                                                               |
| `SourceLinks`    | `source-links.tsx`            | The links to the sites (VF7)                                                                              |
| `VacancyFacts`   | `vacancy-facts.tsx`           | The company, the salary, the place, the 2 dates and the links: a card and the page of a vacancy show them |

`FeedFilterForm` gets a React `key` made from the filters. So the fields show the values of the address after "Back".

`demo-data.ts` gets 30 vacancies, so the feed has 2 pages. They have each status, each currency, closed vacancies, anonymous vacancies and vacancies on 2 sites. The dates are relative to the start of the store. The URLs use the host `example.com`, because the vacancies are not real.

## 3. Texts

| Case                                | Text                                                                                         |
| ----------------------------------- | -------------------------------------------------------------------------------------------- |
| Labels of the filters               | `Status`, `Minimum salary, USD`, `Keyword`, button `Apply filters`, link `Clear the filters` |
| Options of `Status`                 | `All`, `New`, `Viewed`, `Applied`, `Interview`, `Rejected`, `Not interested`                 |
| First option of `Keyword`           | `All`                                                                                        |
| Number of results                   | `1 vacancy`, `28 vacancies`                                                                  |
| Company, salary or place is missing | `Company not shown`, `Salary not shown`, `Place not shown`                                   |
| Salary                              | `2000–3000 USD`, `from 3000 USD`, `up to 3000 USD`, `1500 EUR`                               |
| Place                               | The cities, then `remote`, for example `Kyiv, Lviv, remote`                                  |
| Dates                               | `Published: 22 Dec 2026`, `Checked: 22 Dec 2026, 10:05`                                      |
| Sites                               | `Open on Djinni`, then `Also published on: DOU`                                              |
| Page links                          | `Previous page`, `Page 1 of 2`, `Next page`                                                  |
| No search request                   | `You have no search requests.` and the link `Create a search request`                        |
| No result with filters              | `No vacancies match the filters.` and the link `Clear the filters`                           |
| No result with no filter            | `No vacancies yet. Houndex searches at 10:00 and 18:00 Kyiv time.`                           |
| Page number after the last page     | `This page has no vacancies.` and the link `Open the first page`                             |

## 4. Not in this change

| Item                                                   | Where it goes                                                      |
| ------------------------------------------------------ | ------------------------------------------------------------------ |
| Endpoint of the feed, exchange rates, owner checks     | The back change of the feed (MVP-09)                               |
| The redirect address of Houndex that counts the clicks | The change of the metrics (MVP-15). It replaces `url` of a source. |
| Filters by work format and level                       | The change of the feed, when the sites give the data               |
| The status change on a card                            | Change `261222-0655`                                               |
