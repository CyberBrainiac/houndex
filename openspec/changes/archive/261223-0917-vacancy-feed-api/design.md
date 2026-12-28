# Design — 261223-0917 Vacancy feed API

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Reason                                                                                                                                                                                         |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| VA1 | The feed is a query on read (§3). It starts from the search requests of the customer and goes through the active links, the site queries and the match rows to the postings. No table keeps a feed.                                                                                                                                                                                                                                                                                            | An edit of a search request or a new vacancy shows at once. A copy for each customer can be out of date.                                                                                       |
| VA2 | A posting is in the feed when it is `active` and fresh, its title has no excluded word, and its monthly salary passes the minimum. The minimum is that of the search request and that of the filter. The excluded word is a part of the title, with no difference between upper and lower case. A posting with no salary does not pass a minimum.                                                                                                                                              | MVP-04, MVP-07 and MVP-09. The demo of the front app has the same rules (change `261222-0654`, VF6). `position()` needs no escape of a pattern.                                                |
| VA3 | With no filter `status`, the feed hides `not_interested`. `status=new` gives the vacancies with no `user_vacancy` row.                                                                                                                                                                                                                                                                                                                                                                         | Change `261222-0654`, VF4, and change `261223-0916`, VS2.                                                                                                                                      |
| VA4 | The filters are `status`, `minSalary`, `keyword` and `searchRequestId`. `keyword` is normalized with `normalizeText()` of the site queries and compared with `site_query.keyword`. A foreign `searchRequestId` gives an empty list.                                                                                                                                                                                                                                                            | `searchRequestId` shows the vacancies of one search request. The query already has the owner filter, so a foreign ID finds nothing.                                                            |
| VA5 | The first query gives the IDs of the page, and a second query gives `total`. Then Prisma reads the vacancies of these IDs with the needed fields. The order is the publication date of the main posting, newest first, then the ID, highest first. `skip` of `PageQueryDto` gets the maximum 2147483647.                                                                                                                                                                                       | `count(*) OVER ()` gives no total for a page after the last one. The second key makes the order the same on each request. A larger `skip` does not fit the database parameter and gives `500`. |
| VA6 | The **main posting** of a vacancy gives the title, the company, the salary, the place, the description and the publication date. The order is: active first, then with a salary, then the latest `published_at`, then the lowest ID. `sources` has the first posting of each site in this order. `hrEmail` is the first one that is not null.                                                                                                                                                  | 2 sites can have different data. One fixed order gives the same card in each list. The salary is the most useful difference.                                                                   |
| VA7 | `GET /vacancies/:id` uses `vacancyAccessSql()`. `foundBy` has one item for each link of the customer that found the vacancy: the search request ID, the site, the keyword, the filters, the time and `active`. An ended link counts when its site query found the posting before the end of the link (change `261223-0916`, VS6). NEW `foundByJoinSql(userId)` in `vacancy-access.ts` has this rule for the access and for `foundBy`. The field `keywords` has the keywords of the same links. | It answers "which search found this vacancy", also after an edit of the search request. One rule in one place cannot differ between the access and the answer.                                 |
| VA8 | `GET /applications` gives the vacancies with a status of `APPLICATION_STATUSES`, also closed and old ones, with `take` and `skip`. It needs no search request.                                                                                                                                                                                                                                                                                                                                 | An application must not go away when the site closes the vacancy (MVP-04). Each list has pages (SEC-09.2).                                                                                     |
| VA9 | `VacancyFeedService` maps the rows with `toVacancy()` of `vacancy-view.ts`. The response has no `raw`, no `content_hash` and no `dedup_key`. The list has no `description` and no `hrEmail`.                                                                                                                                                                                                                                                                                                   | SEC-02.4. A list of 100 full texts is large, and the HR contact is needed only on the page of the vacancy.                                                                                     |

A `GET` does not set the status `viewed` (SEC-01.10). The front app sends `PUT /vacancies/:id/status`.

## 2. Shapes

```ts
// packages/shared/src/vacancy.ts
export interface VacancySource { site: string; url: string }

export interface VacancySalary {
  min: number | null;
  max: number | null;
  currency: SalaryCurrency;
  period: 'month' | 'year' | 'hour';
}

export interface Vacancy {
  id: number;
  title: string;
  companyName: string | null;
  salary: VacancySalary | null;
  cities: string[];
  remote: boolean | null;
  keywords: string[]; // of the links in foundBy, in alphabetical order
  sources: VacancySource[];
  publishedAt: string; // ISO text in UTC
  lastCheckedAt: string; // vacancy.last_seen_at
  closed: boolean; // no active posting
  status: VacancyStatus;
}

export interface VacancyFoundBy {
  searchRequestId: number;
  site: string;
  keyword: string;
  filters: { name: string; value: string }[];
  foundAt: string; // posting_match.created_at
  active: boolean; // false: the search request does not use this site query now
}

export interface VacancyDetails extends Vacancy {
  description: string;
  hrEmail: string | null;
  foundBy: VacancyFoundBy[];
}

export interface VacancyPage { items: Vacancy[]; total: number }
```

| Query field       | Endpoint         | Check                                             |
| ----------------- | ---------------- | ------------------------------------------------- |
| `take`, `skip`    | both lists       | `PageQueryDto`: `take` 1–100, `skip` 0–2147483647 |
| `status`          | `GET /vacancies` | One of `VACANCY_STATUSES`                         |
| `minSalary`       | `GET /vacancies` | 1–1000000, USD for a month                        |
| `keyword`         | `GET /vacancies` | 1–60 characters                                   |
| `searchRequestId` | `GET /vacancies` | 1–2147483647                                      |

## 3. Query of the feed

The lines in brackets are there only with the filter. The inner query is the list of the vacancy IDs. The list of the applications has the same outer query, and `total` counts the inner query. Each value goes as a parameter (`Prisma.sql`, SEC-03.1).

```sql
SELECT hits.vacancy_id AS id
FROM (
  SELECT DISTINCT p.vacancy_id
  FROM search_request r
  JOIN search_request_site_query l ON l.search_request_id = r.id AND l.ended_at IS NULL
  JOIN site_query q ON q.id = l.site_query_id
  JOIN posting_match m ON m.site_query_id = q.id
  JOIN vacancy_posting p ON p.id = m.posting_id
  LEFT JOIN currency_rate c ON c.currency = p.salary_currency
  LEFT JOIN user_vacancy uv ON uv.vacancy_id = p.vacancy_id AND uv.user_id = r.user_id
  WHERE r.user_id = $user AND r.deleted_at IS NULL
    AND p.status = 'active'
    AND <freshPostingSql(now)>
    AND NOT EXISTS (
      SELECT 1 FROM unnest(r.exclude_words) AS w(word)
      WHERE position(lower(w.word) in lower(p.title)) > 0
    )
    AND (r.min_salary_usd IS NULL OR <monthlySalaryUsdSql()> >= r.min_salary_usd)
    AND uv.status IS DISTINCT FROM 'not_interested' -- or the filter of the status
    [AND <monthlySalaryUsdSql()> >= $minSalary]
    [AND q.keyword = $keyword]
    [AND r.id = $searchRequestId]
) AS hits
CROSS JOIN LATERAL (
  SELECT b.published_at FROM vacancy_posting b
  WHERE b.vacancy_id = hits.vacancy_id
  ORDER BY (b.status = 'active') DESC,
    (coalesce(b.salary_max, b.salary_min) IS NOT NULL) DESC,
    b.published_at DESC, b.id
  LIMIT 1
) AS main
ORDER BY main.published_at DESC, hits.vacancy_id DESC
LIMIT $take OFFSET $skip;
```

A trial on PostgreSQL 18 with 30000 postings and 7667 vacancies in one feed took about 55 ms. The present indexes are enough.
