# Design — 261223-0916 Vacancy status tables and API

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                                                                                                                                                                          | Reason                                                                                                                                                                                                                                                                                        |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| VS1 | NEW table `user_vacancy` with the primary key (`user_id`, `vacancy_id`). `vacancy_id` points to the canonical vacancy, not to a posting.                                                                                                                                                                                                                                                                          | The customer has one status for a vacancy, also when 2 sites show it.                                                                                                                                                                                                                         |
| VS2 | A row exists only after an action of the customer. The status `new` is not stored: it means "no row".                                                                                                                                                                                                                                                                                                             | The feed comes from the matches of the site queries. A row for each customer and each vacancy would copy this data many times.                                                                                                                                                                |
| VS3 | NEW enum `UserVacancyStatus` with the 9 statuses that a customer can choose, in the order of change `261223-0746`: `viewed`, `applied`, `hr_interview`, `test_task`, `tech_interview`, `c_level_interview`, `offer`, `rejected`, `not_interested`.                                                                                                                                                                | The database refuses a wrong status. The front app has the same list.                                                                                                                                                                                                                         |
| VS4 | NEW table `user_vacancy_event`: one row for each real change of the status. The service writes it in the transaction of the change. No endpoint reads it now.                                                                                                                                                                                                                                                     | The dates of the hiring steps are the base of later statistics, for example the time from `applied` to `hr_interview`. Nobody can restore them later.                                                                                                                                         |
| VS5 | `PUT /vacancies/:id/status` with `{ status }` writes with `INSERT … ON CONFLICT DO UPDATE … WHERE status <> excluded.status`. The row count tells if the status changed. The access check, the write and the event are in one transaction. It returns `204 No Content`.                                                                                                                                           | One statement is safe for parallel requests. The same status two times makes no second event.                                                                                                                                                                                                 |
| VS6 | A customer has access to a vacancy when a status row exists. A customer also has access when a site query of their search requests found it. Ended links and deleted search requests count for the postings that the site query found before the end of the link. NEW `vacancyAccessSql(userId)` in `vacancy-access.ts` has the rule. No access gives `404 Not Found`, also for a session with no `app_user` row. | Without this rule, any customer can read all vacancies and HR emails by counting the IDs up (SEC-01.1). The history keeps an old vacancy open after an edit of the search request. Other customers can use the same site query later, and their new vacancies are not a part of this history. |
| VS7 | The foreign key to `vacancy` has `ON DELETE CASCADE`.                                                                                                                                                                                                                                                                                                                                                             | `deleteSiteData()` must delete the vacancies of a site that asks to stop. A status must not block it.                                                                                                                                                                                         |

## 2. Tables

`user_vacancy`:

| Column       | Type                     | Rule                                                                     |
| ------------ | ------------------------ | ------------------------------------------------------------------------ |
| `user_id`    | `uuid`                   | Primary key part 1, foreign key to `app_user`, `ON DELETE CASCADE`       |
| `vacancy_id` | `integer`                | Primary key part 2, foreign key to `vacancy`, `ON DELETE CASCADE`, index |
| `status`     | enum `UserVacancyStatus` | Not null                                                                 |
| `created_at` | `timestamptz`            | Not null, the first action                                               |
| `updated_at` | `timestamptz`            | Not null, the last change of the status                                  |

`user_vacancy_event`:

| Column                  | Type                      | Rule                                                                |
| ----------------------- | ------------------------- | ------------------------------------------------------------------- |
| `id`                    | `integer`, auto increment | Primary key                                                         |
| `user_id`, `vacancy_id` | `uuid`, `integer`         | Not null, foreign key to `user_vacancy`, `ON DELETE CASCADE`, index |
| `status`                | enum `UserVacancyStatus`  | Not null, the new status                                            |
| `created_at`            | `timestamptz`             | Not null, default `now()`                                           |

## 3. Shapes

```ts
// packages/shared/src/vacancy-status.ts
export const VACANCY_STATUSES = [
  'new', 'viewed', 'applied', 'hr_interview', 'test_task', 'tech_interview',
  'c_level_interview', 'offer', 'rejected', 'not_interested',
] as const;
export type VacancyStatus = (typeof VACANCY_STATUSES)[number];
/** The statuses that a customer can choose. */
export type ChosenStatus = Exclude<VacancyStatus, 'new'>;
/** The statuses of an application. */
export const APPLICATION_STATUSES: readonly ChosenStatus[] = [
  'offer', 'c_level_interview', 'tech_interview', 'test_task',
  'hr_interview', 'applied', 'rejected',
];
```

The lists are values in `@repo/shared`, because the back app checks the input with them and the front app shows them.
