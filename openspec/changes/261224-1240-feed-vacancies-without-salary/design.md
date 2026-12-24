# Design — 261224-1240 Vacancies with no salary in the feed

## 1. Decisions

| ID  | Decision                                                                                                         | Reason                                                                                                                           |
| --- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| MS1 | A vacancy with no known salary passes the minimum salary of a search request.                                    | The customer can ask the company for the salary. A hidden vacancy is lost.                                                       |
| MS2 | The rule compares the highest known salary of all active postings of the vacancy, not the salary of one posting. | One site can give the salary, and another site can give none. The posting with no salary must not show a vacancy that pays less. |
| MS3 | A salary with no currency rate is not known, so it hides nothing.                                                | The system cannot tell that the vacancy pays less.                                                                               |
| MS4 | The filter `minSalary` of the feed keeps its rule: a vacancy with no known salary does not pass.                 | The customer sets it for one look at the list, to see only the salaries that fit.                                                |

## 2. Condition

It replaces the condition of VA2 (change `261223-0917`) for the search request `r` and the posting `p`:

```sql
(r.min_salary_usd IS NULL OR ((
  SELECT max(<monthlySalaryUsdSql()>)
  FROM vacancy_posting s
  LEFT JOIN currency_rate ON currency = salary_currency
  WHERE s.vacancy_id = p.vacancy_id AND s.status = 'active'
) < r.min_salary_usd) IS NOT TRUE)
```

`max()` gives null when no active posting has a known salary. A comparison with null is not true, so the vacancy passes. The subquery uses the index of `vacancy_id`.
