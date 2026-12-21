# Design — 261217-1337 Vacancy ingest

## 1. Decisions

| ID   | Decision                                                                                                                                                                                                                                                                                                                                                                                                            | Reason                                                                                                                                                                                                                                                                                                                                                   |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| VI1  | NEW tables `vacancy`, `vacancy_posting`, `posting_match` and NEW enum `PostingStatus` (`active`, `closed`) (§2).                                                                                                                                                                                                                                                                                                    | The two vacancy tables of `docs/scraper-architecture.md` §6.1: site data in the posting, the canonical vacancy as a link that can change.                                                                                                                                                                                                                |
| VI2  | NEW `IngestService` binds `VACANCY_SINK` (change `261217-1331`, EN12) in place of `NoopVacancySink`.                                                                                                                                                                                                                                                                                                                | The engine and the ingest stay apart: the engine reads the sites, the ingest owns the rules of the database.                                                                                                                                                                                                                                             |
| VI3  | `save(site, siteQueryId, drafts)` writes each draft in one `prisma.$transaction`: it reads the posting by (`site`, `external_id`) with `FOR UPDATE`; when there is no posting, it makes a `vacancy` row and the posting; then it writes the `posting_match` row. The unique index on (`site`, `external_id`) stays as the last guard: a violation fails the transaction, and the job retry writes the draft again.  | One queue for each site with one job at a time (change `261217-1325`, SR4) gives one writer for each site, so the read before the write has no race. SEC-10.4: a posting never stays with no vacancy or no match.                                                                                                                                        |
| VI4  | A new posting gets `first_seen_at`, `last_seen_at` and `content_changed_at` = now, and the state `new`. In this change each new posting gets its own `vacancy` row. The change of the cross-site deduplication adds the dedup key and the search for a candidate.                                                                                                                                                   | One posting, one vacancy is correct until the deduplication exists. The feed and the digest can read `vacancy` from the start.                                                                                                                                                                                                                           |
| VI5  | A known posting: `last_seen_at` = now, `site_updated_at` and `published_at` from the draft, and `last_seen_at` of its vacancy = now. When `content_hash` is different, or the posting is `closed`, the ingest overwrites all scraped fields and `raw`, sets `content_changed_at` = now and `status` = `active`, and gives the state `changed`. Else it gives `unchanged`.                                           | The latest version wins, with no history table (`docs/scraper-architecture.md` §7, level 1). A new date alone must not count as a change of the text, but the freshness needs the new date.                                                                                                                                                              |
| VI6  | `content_hash` is the SHA-256 (hex, `node:crypto`) of the JSON array `[title, companyName, salary, cities, description]` of the draft, with the keys of `salary` in a fixed order.                                                                                                                                                                                                                                  | The fields that a user reads. A change of `raw` order or of a date does not change the hash.                                                                                                                                                                                                                                                             |
| VI7  | `posting_match` has the key (`site_query_id`, `posting_id`) and `created_at`. The ingest writes it with `ON CONFLICT DO NOTHING` when `siteQueryId` is not `null`.                                                                                                                                                                                                                                                  | Two site queries that find one vacancy give one posting and two match rows (MVP-09). `created_at` tells the digest when a site query found the posting first.                                                                                                                                                                                            |
| VI8  | `needDetail(site, externalIds)` returns the IDs that have no posting.                                                                                                                                                                                                                                                                                                                                               | Only a new posting needs the vacancy page (`docs/scraper-architecture.md` §6.3, step 4).                                                                                                                                                                                                                                                                 |
| VI9  | `matchFeed(site, siteQuery, newSince)` selects the `active` postings of the site that are fresh (`coalesce(site_updated_at, published_at)` in the last 14 days) and match the keyword (VI10). It writes their `posting_match` rows with `ON CONFLICT DO NOTHING` in one statement. `found` = the number of matches; `newCount` = the matches with `first_seen_at` ≥ `newSince`.                                     | A feed site has no keyword search (change `261217-1331`, EN11). `newCount` has the same meaning as in search mode: postings that are new in this run.                                                                                                                                                                                                    |
| VI10 | Keyword match: the lower-case title, or one of the `categories` of the posting, has the keyword as a whole word. A whole word has no letter, digit or `_` just before it and just after it. `keywordPattern(keyword)` escapes the keyword for a PostgreSQL regular expression; the query sends the pattern as a parameter (SEC-03.1). The filters of the site query are not used: a feed site query has no filters. | `java` must not match `JavaScript`. The categories of the site add the vacancies with a general title (a "Backend Engineer" in the category "node.js розробник"). The full text is not used: short keywords (`qa`, `react`) are in many texts. The `C.UTF-8` locale of change `261217-1318` makes `[[:alnum:]]` and `lower()` work for Cyrillic letters. |
| VI11 | The log of the ingest has the site, the IDs and the counts only: no title, no description, no `hrEmail`.                                                                                                                                                                                                                                                                                                            | SEC-10.6.                                                                                                                                                                                                                                                                                                                                                |

## 2. Tables

`vacancy`:

| Column         | Type          | Rule                                 |
| -------------- | ------------- | ------------------------------------ |
| `id`           | `integer`     | Primary key                          |
| `created_at`   | `timestamptz` | Not null, default `now()`            |
| `last_seen_at` | `timestamptz` | Not null, the latest of its postings |

`vacancy_posting`:

| Column                          | Type                 | Rule                                        |
| ------------------------------- | -------------------- | ------------------------------------------- |
| `id`                            | `integer`            | Primary key                                 |
| `site`                          | enum `Site`          | Not null                                    |
| `external_id`                   | `varchar(100)`       | Not null                                    |
| `vacancy_id`                    | `integer`            | Not null, foreign key to `vacancy`          |
| `url`                           | `varchar(500)`       | Not null                                    |
| `title`                         | `varchar(300)`       | Not null                                    |
| `company_name`                  | `varchar(200)`       | Null for an anonymous vacancy               |
| `salary_min`, `salary_max`      | `integer`            | Null when not given                         |
| `salary_currency`               | `char(3)`            | Null when there is no salary                |
| `salary_period`                 | `varchar(10)`        | Null when there is no salary                |
| `cities`, `categories`          | `text[]`             | Not null, default `{}`                      |
| `remote`                        | `boolean`            | Null when the site does not say             |
| `experience_years`              | `smallint`           | Null when not given                         |
| `english_level`                 | `varchar(30)`        | Null when not given                         |
| `description`                   | `text`               | Not null, plain text                        |
| `hr_email`                      | `varchar(254)`       | Null when not given                         |
| `raw`                           | `jsonb`              | Not null                                    |
| `content_hash`                  | `char(64)`           | Not null                                    |
| `published_at`                  | `timestamptz`        | Not null                                    |
| `site_updated_at`               | `timestamptz`        | Null when the site gives no update date     |
| `first_seen_at`, `last_seen_at` | `timestamptz`        | Not null                                    |
| `content_changed_at`            | `timestamptz`        | Not null                                    |
| `checked_at`                    | `timestamptz`        | Null until the closing check (later change) |
| `status`                        | enum `PostingStatus` | Not null, default `active`                  |

Indexes: unique (`site`, `external_id`); (`vacancy_id`); (`site`, `status`) for `matchFeed()`.

`posting_match`:

| Column          | Type          | Rule                                      |
| --------------- | ------------- | ----------------------------------------- |
| `site_query_id` | `integer`     | Foreign key to `site_query`, cascade      |
| `posting_id`    | `integer`     | Foreign key to `vacancy_posting`, cascade |
| `created_at`    | `timestamptz` | Not null, default `now()`                 |

Primary key (`site_query_id`, `posting_id`). Index (`posting_id`).

## 3. Write of one draft

```mermaid
flowchart TD
  S(["save(): one draft"]) --> R["read posting<br/>FOR UPDATE"]
  R --> N{"posting found?"}
  N -- "yes" --> H{"hash different<br/>or closed?"}
  N -- "no" --> V["insert vacancy<br/>and posting: new"]
  H -- "yes" --> C["overwrite fields: changed"]
  H -- "no" --> U["update dates: unchanged"]
  C --> M["insert posting_match<br/>when site query is set"]
  U --> M
  V --> M
  M --> E(["Commit"])
```
