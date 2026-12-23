# site-filter

## Purpose

The system keeps the search filters of each site as JSON in the database. Each filter has a stable name for Houndex and a site key that the site can change. An admin changes a site key with one request, and each old version stays. A customer reads the filters for the form of a search request. The scraper changes the stable filters of a site query to the site keys of today.

Shared data of the examples:

- `exp` is the filter `{ name: 'exp_level', label: 'Experience', param: 'exp_level', multiple: true, options: [{ value: '2y', label: '2 years', siteValue: '2y' }, { value: '3y', label: '3 years', siteValue: '3y' }] }`.
- `renamed` is `exp` with `param: 'experience'` and the `siteValue` `24` for the option `2y`.
- The database test builds the app with `createTestApp({ verifier })`, and empties `site_filter_catalog` before each test. "User A" has no role. "Admin" has the role `admin`.
- "Version 1" is the `djinni` catalog with the version 1 and the filters `[exp]`.

## Requirements

### Requirement: Rules of a catalog

`checkCatalogRules()` SHALL return one problem for each broken rule 6–10 of change `261223-0912` `design.md` §4. It SHALL return an empty list for a correct catalog.

#### Scenario: Correct catalog has no problem

- **WHEN** the rules check `[exp]` for `djinni` with no last version
- **THEN** the result is an empty list

#### Scenario: Changed site key is correct

- **GIVEN** the last version is `[exp]`
- **WHEN** the rules check `exp` with `param: 'experience'` and the `siteValue` `2` for the option `2y`
- **THEN** the result is an empty list

#### Scenario: Missing option is a problem

- **GIVEN** the last version is `[exp]`
- **WHEN** the rules check `exp` with only the option `3y`
- **THEN** the result has 1 problem with `exp_level` and `2y`

#### Scenario: Retired option is correct

- **GIVEN** the last version is `[exp]`
- **WHEN** the rules check `exp` with `retired: true` on the option `2y`
- **THEN** the result is an empty list

#### Scenario: Repeated names are a problem

- **WHEN** the rules check `[exp, exp]` for `djinni`
- **THEN** the result has a problem with `exp_level`

#### Scenario: Parameter of the adapter is a problem

- **WHEN** the rules check `exp` with `param: 'page'` for `djinni`
- **THEN** the result has a problem with `page`

#### Scenario: Feed site has no filters

- **WHEN** the rules check `[exp]` for `happymonday`
- **THEN** the result has a problem with `happymonday`

### Requirement: New version of a catalog

`POST /admin/site-filters/:site` SHALL save the filters as the next version of the site and return `201 Created` with it. It SHALL NOT change an old version. It SHALL return `409 Conflict` when `baseVersion` is not the last version.

#### Scenario: Admin changes a site key

- **GIVEN** Version 1 exists
- **WHEN** Admin sends `POST /admin/site-filters/djinni` with `baseVersion: 1`, `note: 'New key'` and `exp` with `param: 'experience'`
- **THEN** the back app returns `201 Created` with `version: 2`
- **AND** the version 1 still has `param: 'exp_level'`

#### Scenario: Old base version is refused

- **GIVEN** `djinni` has the versions 1 and 2
- **WHEN** Admin sends `POST /admin/site-filters/djinni` with `baseVersion: 1`
- **THEN** the back app returns `409 Conflict`
- **AND** `djinni` has 2 versions

#### Scenario: Parallel changes make one version

- **GIVEN** Version 1 exists
- **WHEN** Admin sends 2 equal requests with `baseVersion: 1` at the same time
- **THEN** one response is `201 Created`, and the other is `409 Conflict`

#### Scenario: Broken rule is refused

- **GIVEN** Version 1 exists
- **WHEN** Admin sends `POST /admin/site-filters/djinni` with `baseVersion: 1` and `filters: []`
- **THEN** the back app returns `400 Bad Request` with the error code `VALIDATION_FAILED`

#### Scenario: Wrong JSON is refused (SEC-02.1)

- **WHEN** Admin sends a filter with the name `Exp Level`, then a filter with the unknown field `script`, then the site `work`
- **THEN** each response is `400 Bad Request`
- **AND** `site_filter_catalog` has no row

#### Scenario: Regular user cannot change a catalog (SEC-01.4)

- **WHEN** User A sends `POST /admin/site-filters/djinni` with a correct body
- **THEN** the back app returns `403 Forbidden`

#### Scenario: Cross-site request cannot change a catalog (SEC-01.12)

- **WHEN** Admin sends `POST /admin/site-filters/djinni` with `Sec-Fetch-Site: cross-site`
- **THEN** the back app returns `403 Forbidden`

### Requirement: Versions of a catalog

`GET /admin/site-filters/:site` SHALL return the versions of the site as `{ items, total }`, the newest first, for the role `admin` only.

#### Scenario: Admin reads the versions

- **GIVEN** `djinni` has the versions 1 and 2
- **WHEN** Admin sends `GET /admin/site-filters/djinni?take=1`
- **THEN** the back app returns `200 OK` with `total: 2` and one item with `version: 2` and its full filters

#### Scenario: Regular user cannot read the versions (SEC-01.4)

- **WHEN** User A sends `GET /admin/site-filters/djinni`
- **THEN** the back app returns `403 Forbidden`

### Requirement: Filters for a search request

`GET /site-filters` SHALL return one group for each site with the filters of the active catalog. It SHALL NOT return a site key or a retired item.

#### Scenario: Customer reads the filters

- **GIVEN** `djinni` has the version 2 with `exp`, where the option `2y` is retired
- **WHEN** User A sends `GET /site-filters`
- **THEN** the back app returns `200 OK` with 3 groups
- **AND** the `djinni` group has `version: 2` and the filter `exp_level` with only the option `3y`
- **AND** the `dou` group has `version: 0` and no filters
- **AND** the body has no `param` and no `siteValue`

#### Scenario: Anonymous user reads no filters (SEC-01.3)

- **WHEN** a client with no session sends `GET /site-filters`
- **THEN** the back app returns `401 Unauthorized`

### Requirement: Check at the read

The service SHALL check the JSON of a row before it uses the row. For a wrong row, it SHALL log an error with the site and the version, and SHALL use the newest correct version.

#### Scenario: Row with a wrong shape is not used

- **GIVEN** Version 1 exists, and a `djinni` row with the version 2 has the `filters` `[{ "name": "exp_level" }]`
- **WHEN** the code calls `active('djinni')`
- **THEN** the result is Version 1
- **AND** the log has 1 `error` line with `djinni` and `2`

### Requirement: First catalogs

`seedSiteFilterCatalogs()` SHALL write the version 1 of change `261223-0912` `design.md` §5 for `djinni` and `dou` when the site has no version. The catalogs SHALL pass all rules.

#### Scenario: Seed runs two times

- **WHEN** the test runs `seedSiteFilterCatalogs()` two times
- **THEN** `site_filter_catalog` has 2 rows: `djinni` and `dou`, each with the version 1

#### Scenario: Seed keeps a newer version

- **GIVEN** `djinni` has the versions 1 and 2
- **WHEN** the test runs `seedSiteFilterCatalogs()`
- **THEN** `djinni` has 2 versions

### Requirement: Parameters of a site

`toSiteParams(catalog, filters)` SHALL give the site key and the site value of each filter, in the order of the filters. It SHALL give nothing for a retired item, and nothing for an item that the catalog does not have. `SiteFilterService.paramsOf()` SHALL log an error for a missing item.

#### Scenario: Stable filter gets the site key

- **WHEN** `toSiteParams([renamed], [{ name: 'exp_level', value: '2y' }])` runs
- **THEN** the result is `[{ param: 'experience', value: '24' }]`

#### Scenario: Retired option gives no parameter

- **GIVEN** the option `2y` of `exp` is retired
- **WHEN** `toSiteParams()` runs with the filters `2y` and `3y` of `exp_level`
- **THEN** the result is `[{ param: 'exp_level', value: '3y' }]`

#### Scenario: Unknown filter gives no parameter

- **GIVEN** the active `djinni` catalog is `[exp]`
- **WHEN** `paramsOf('djinni', filters)` runs with the filters `city` `kyiv` and `exp_level` `2y`
- **THEN** the result is `[{ param: 'exp_level', value: '2y' }]`
- **AND** the log has 1 `error` line with `djinni` and `city`

#### Scenario: Site query with no filters reads no catalog

- **WHEN** `paramsOf('djinni', [])` runs
- **THEN** the result is an empty list
- **AND** the database gets no query
