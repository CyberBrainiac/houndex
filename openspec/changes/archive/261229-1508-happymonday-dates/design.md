# Design — 261229-1508 Freshness of Happy Monday vacancies

## 1. Decisions

| ID  | Decision                                                                                                                                                                        | Reason                                                                                                                                                                                                                                                                                                  |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| HD1 | `HappyMondayAdapter.toPosting()` gives `updatedAt: null`. `raw` keeps `updated_at`. The rule of a fresh vacancy does not change.                                                | The site renews `updated_at` of almost all vacancies each day, with no change of the text. The date does not tell that the company updated the vacancy. `published_at` stays the same. With `null`, each part that uses freshness is correct with no more code: the feed, the digest and `matchFeed()`. |
| HD2 | No migration. The ingest copies the dates of each draft to the known posting. The first cycle after the release reads the whole feed (change `261229-1507`) and sets the dates. | A posting that is not in the feed anymore keeps its old date. It stops to be fresh 14 days after that date at the latest.                                                                                                                                                                               |
| HD3 | A new text of an old vacancy does not make it fresh again.                                                                                                                      | The content hash can find a new text, but a small correction would bring a vacancy of March back to the top.                                                                                                                                                                                            |

## 2. Effect on the numbers

The feed on 2026-12-29 has 239 vacancies. By the publication date, 41 of them are fresh, and 198 are older than 14 days. The oldest ones are from March.

All 239 are still open on the site. The rule "14 days" of the MVP hides an open vacancy after this time on each site, so Happy Monday is not an exception.
