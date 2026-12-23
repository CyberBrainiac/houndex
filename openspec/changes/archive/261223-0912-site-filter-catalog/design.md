# Design — 261223-0912 Site filter catalog

## 1. Decisions

| ID   | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Reason                                                                                                                                         |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| SF1  | NEW table `site_filter_catalog` with one row for each version. The column `filters` is `jsonb`. The active catalog of a site is the row with the highest `version` that passes the check of SF4. A site with no such row has no filters.                                                                                                                                                                                                                                                                                                | A new key of a site is new data, not a new column. So it needs no migration.                                                                   |
| SF2  | A version never changes and is never deleted. To go back, an admin sends the old JSON as a new version.                                                                                                                                                                                                                                                                                                                                                                                                                                 | The history shows which key Houndex used on each day. No "active" flag can point to two rows.                                                  |
| SF3  | Each filter has a stable name (`name`, `value`) and a site key (`param`, `siteValue`) (§3). Search requests and site queries store only the stable name.                                                                                                                                                                                                                                                                                                                                                                                | When Djinni renames `exp_level`, only `param` changes. The search requests, the hash of the site queries and the shared scraping stay correct. |
| SF4  | The DTO classes of `POST` describe the JSON with nested `class-validator` rules (§4). NEW decorator `IsPlainText(min, max)` counts the characters as PostgreSQL does, and refuses the control characters. `readCatalog(json)` runs the same classes for a row from the database. For a wrong row, the service writes an `error` log line with the site and the version, and uses the version before it. When the last row is wrong, a new version still gets the next number, and the rules compare it with the newest correct version. | One definition checks both ways. An error in one row that a person edited by hand in pgAdmin does not stop the scraping of a site.             |
| SF5  | `checkCatalogRules(site, previous, next)` in `site-filter-rules.ts` checks the rules between the items (§4, rules 6 to 10). It returns a list of problems.                                                                                                                                                                                                                                                                                                                                                                              | A decorator sees one field only. A pure function has short tests.                                                                              |
| SF6  | A new version keeps each `name` and each `value` of the last version. An item that the site does not have now gets `retired: true`. A retired item is not offered for a new choice, and the scraper sends no key for it.                                                                                                                                                                                                                                                                                                                | A stored choice always has a meaning. With no key, the search gets wider and does not fail.                                                    |
| SF7  | `GET /site-filters` gives the active filters of each site with `name`, `label` and the options. It gives no `param`, no `siteValue`, no retired item and no filter whose options are all retired.                                                                                                                                                                                                                                                                                                                                       | The form of a search request needs only these fields.                                                                                          |
| SF8  | `POST /admin/site-filters/:site` has `baseVersion`: the version that the admin edited, or 0 for the first one. Another last version gives `409 Conflict`. The unique index is the last guard: `INSERT … ON CONFLICT DO NOTHING` writes no row, and the response is `409 Conflict`.                                                                                                                                                                                                                                                      | Two open editors cannot overwrite each other with no sign.                                                                                     |
| SF9  | `GET /admin/site-filters/:site` gives the versions, newest first, with the full JSON and pages (`PageQueryDto`).                                                                                                                                                                                                                                                                                                                                                                                                                        | The admin copies the last JSON, edits it and sends it back.                                                                                    |
| SF10 | `seedSiteFilterCatalogs()` writes version 1 (§5) for `djinni` and `dou` when the site has no version. `happymonday` has no filters: it is a feed with a local match, and the rules refuse a filter for it.                                                                                                                                                                                                                                                                                                                              | The first data must exist before an admin can sign in. A second run changes nothing.                                                           |

## 2. Table `site_filter_catalog`

| Column       | Type                      | Rule                                     |
| ------------ | ------------------------- | ---------------------------------------- |
| `id`         | `integer`, auto increment | Primary key                              |
| `site`       | enum `Site`               | Not null                                 |
| `version`    | `integer`                 | Not null, 1 or more. Unique with `site`. |
| `filters`    | `jsonb`                   | Not null, the shape of §3                |
| `note`       | `varchar(200)`            | Null or the reason of the change         |
| `created_at` | `timestamptz`             | Not null, default `now()`                |

## 3. Shape of the JSON

```json
[
  {
    "name": "exp_level",
    "label": "Experience",
    "param": "exp_level",
    "multiple": true,
    "options": [
      { "value": "2y", "label": "2 years", "siteValue": "2y" },
      { "value": "3y", "label": "3 years", "siteValue": "3y" }
    ]
  }
]
```

| Field                | Who reads it | Meaning                                                                                     |
| -------------------- | ------------ | ------------------------------------------------------------------------------------------- |
| `name`, `value`      | Houndex      | The stable name. It never changes.                                                          |
| `label`              | The customer | The text in the form                                                                        |
| `param`, `siteValue` | The site     | The query parameter of the site and its value. An admin changes them when the site changes. |
| `multiple`           | Houndex      | `true`: the customer can choose more than one option. The scraper repeats the parameter.    |
| `retired`            | Houndex      | Optional, for a filter or an option (SF6)                                                   |

## 4. Rules

| #   | Rule                                                                                                                                                                      |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `filters` has 0–30 filters. A filter has 1–100 options.                                                                                                                   |
| 2   | `name` agrees with `^[a-z][a-z0-9_]{0,29}$`. `value` agrees with `^[a-z0-9][a-z0-9_.+-]{0,59}$`. These are inside the limits of `site_query` (change `261217-1324`, SQ4). |
| 3   | `label` has 1–60 characters, and `note` has 1–200. They have no control character.                                                                                        |
| 4   | `param` agrees with `^[A-Za-z][A-Za-z0-9_.-]{0,59}$`.                                                                                                                     |
| 5   | `siteValue` has 0–100 characters and no control character: `jsonb` cannot store `\u0000`. An empty text is correct: DOU has the flag `remote`.                            |
| 6   | Each `name` is unique in the list. Each `value` is unique in its filter.                                                                                                  |
| 7   | Each `param` is unique in the filters that are not retired.                                                                                                               |
| 8   | `param` is not a parameter of the adapter: `all_keywords`, `search_type` and `page` for `djinni`, `search` for `dou`.                                                     |
| 9   | Each `name` and `value` of the last version is in the new version (SF6).                                                                                                  |
| 10  | A site in feed mode (`happymonday`) has an empty list.                                                                                                                    |

A problem gives `400 Bad Request` with the error code `VALIDATION_FAILED` and a message that names the rule and the filter.

## 5. First versions

The values come from the search pages of the sites, checked on 2026-12-23 with the keyword `react`.

| Site     | `name`          | `param`         | `multiple` | Options (`value` = `siteValue`, except where the table gives both)                              |
| -------- | --------------- | --------------- | ---------- | ----------------------------------------------------------------------------------------------- |
| `djinni` | `exp_level`     | `exp_level`     | yes        | `no_exp`, `1y` to `10y`                                                                         |
| `djinni` | `english_level` | `english_level` | yes        | `no_english`, `basic`, `pre`, `intermediate`, `upper`, `fluent`, `proficient`, `native`         |
| `djinni` | `work_format`   | `format`        | yes        | `remote`, `hybrid`, `office`                                                                    |
| `djinni` | `employment`    | `employment`    | yes        | `fulltime`, `parttime`                                                                          |
| `dou`    | `exp`           | `exp`           | no         | `0-1`, `1-3`, `3-5`, `5plus`                                                                    |
| `dou`    | `remote`        | `remote`        | no         | `yes` → empty text                                                                              |
| `dou`    | `city`          | `city`          | no         | `kyiv` → `Київ`, `lviv` → `Львів`, `dnipro` → `Дніпро`, `kharkiv` → `Харків`, `odesa` → `Одеса` |

The labels are the English texts of the filters on Djinni. DOU has only Ukrainian texts, so its labels are their translations.

Facts of the check:

- Djinni ignores an unknown parameter or value and gives all vacancies. So a renamed key shows no error: the results only get wider.
- DOU gives 0 results for an unknown value of `exp`.
- DOU reads only the last value of a repeated `exp`. So `multiple` is `false`.

## 6. Shapes

```ts
// packages/shared/src/site-filter.ts
export interface SiteFilterOption { value: string; label: string }
export interface SiteFilterInfo {
  name: string;
  label: string;
  multiple: boolean;
  options: SiteFilterOption[];
}
/** The filters of one site for the form of a search request. */
export interface SiteFilterGroup {
  site: string;
  version: number; // 0: the site has no catalog
  filters: SiteFilterInfo[];
}
```

The response of the admin endpoints stays in the back app: `{ site, version, filters, note, createdAt }`.
