# Delta for vacancy-pages

## MODIFIED Requirements

### Requirement: Name of a site

`siteName(site)` of `@repo/shared` SHALL give the name of the site. For a site with no name in its list, it SHALL give the ID of the site.

#### Scenario: Known site and new site

- **WHEN** the code calls `siteName('happymonday')`, `siteName('newsite')` and `siteName('constructor')`
- **THEN** the results are `Happy Monday`, `newsite` and `constructor`
