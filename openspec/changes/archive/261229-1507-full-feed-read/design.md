# Design — 261229-1507 Full read of a feed in each cycle

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                 | Reason                                                                                                                                                                                                                                                                                                    |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FF1 | `prepare()` of a cycle run gives `since: null` to `feedRequest()`. A query run keeps `since`: the start of the last `done` run minus 10 minutes.                                                         | The full feed has 3 pages, so a cycle needs 3 requests. An empty answer to a full read is always a problem. An empty answer with `since` is normal: the morning cycle got 0 vacancies from a good feed. A query run can come many times in a row, one for each new keyword, so it reads only the changes. |
| FF2 | The stop rules "old" and "unchanged" do not apply to a feed. NEW `feedStopReason(page)` in `stop-rules.ts` gives only `last-page`. The loop guard stays.                                                 | The feed has the order of the update time, and the site renews this time for almost all vacancies each day. So the order tells nothing about new or old vacancies (§2).                                                                                                                                   |
| FF3 | When the runner has `prepare()`, `found` and `new_count` of the run are the totals of `prepare()` only. `pages` and `requests` count all steps. `scrape_run_query` keeps the matches of each site query. | A site query of a feed finds vacancies that `prepare()` counted already. The sum counts them two times, and it also counts the matches of earlier runs.                                                                                                                                                   |
| FF4 | The rule of `cycle.degraded` does not change (change `261217-1355`, AL5). With FF1 and FF3, `found` of a feed site is 0 only when the full feed is empty.                                                | One rule for all sites. Without FF1, each morning cycle would send a wrong alert.                                                                                                                                                                                                                         |
| FF5 | The adapter does not change. With `since: null`, Happy Monday still gets now minus 14 days.                                                                                                              | On 2026-12-29, the feed gave the same 239 vacancies with this time and with no time.                                                                                                                                                                                                                      |

## 2. Check of the feed

The feed of Happy Monday on 2026-12-29 at 15:20 Kyiv time, with `category=it` and `per_page=100`:

| Fact                                                    | Value                                 |
| ------------------------------------------------------- | ------------------------------------- |
| Vacancies                                               | 239 on 3 pages                        |
| Order                                                   | `updated_at`, the latest first        |
| `updated_at` of today between 14:16 and 14:45 Kyiv time | 229 of 239                            |
| Published since 28 December                             | 0 on page 1, 2 on page 2, 1 on page 3 |

A cycle at 18:00 sees the 229 vacancies as changed since the morning. When page 1 has only known vacancies, the old rule stops there and does not read the 3 new ones.
