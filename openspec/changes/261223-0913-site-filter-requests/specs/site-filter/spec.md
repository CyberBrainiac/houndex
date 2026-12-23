# Delta for site-filter

The shared data is `exp` of change `261223-0912`. `renamed` is `exp` with `param: 'experience'` and the `siteValue` `24` for the option `2y`.

## ADDED Requirements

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
