# Design — 261222-0656 Applications page

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                       | Reason                                                                                                         |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| AP1 | NEW data function `listApplications()` gives the vacancies with the status `applied`, `interview` or `rejected`. It does not read the search requests, and it gives closed vacancies too. The query key is `['applications']`. | A filter of the feed cannot do this: the feed hides closed vacancies and vacancies of deleted search requests. |
| AP2 | The page shows 3 sections in the order `Interview`, `Applied`, `Rejected`. Each heading has the number of vacancies. A section with no vacancy does not show.                                                                  | The interviews need the attention of the customer first.                                                       |
| AP3 | Each item has `StatusControl`. `useSetStatus()` invalidates `['applications']`, so the item moves or goes away.                                                                                                                | No new code for the change of a status.                                                                        |
| AP4 | An item shows the title, the company and the links to the sites. The title links to the page of the vacancy. A closed vacancy has the text `Closed`. The newest publication date comes first.                                  | The page is an overview. The page of the vacancy has all data.                                                 |

## 2. Shapes and texts

```ts
// apps/front/src/features/vacancies/vacancies.api.ts
export function listApplications(options?: { signal?: AbortSignal }): Promise<Vacancy[]>;
```

| Case             | Text                                                                                                         |
| ---------------- | ------------------------------------------------------------------------------------------------------------ |
| Section headings | `Interview (1)`, `Applied (2)`, `Rejected (1)`                                                               |
| No application   | `You have no applications. Set the status "Applied" on the page of a vacancy.` and the link `Open vacancies` |

## 3. Not in this change

| Item                       | Where it goes                                                      |
| -------------------------- | ------------------------------------------------------------------ |
| Pages of the list          | The back change of the statuses, with `take` and `skip` (SEC-09.2) |
| Date of each status change | The same back change: it saves the date                            |
