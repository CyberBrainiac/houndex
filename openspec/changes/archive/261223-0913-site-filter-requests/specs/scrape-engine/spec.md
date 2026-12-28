# Delta for scrape-engine

## ADDED Requirements

### Requirement: Parameters of a site query

In search mode, the engine SHALL read the site parameters of a site query one time before its first page. It SHALL give them to the adapter for each page.

#### Scenario: Each page gets the parameters

- **GIVEN** `paramsOf()` gives `[{ param: 'exp', value: '1-3' }]`, and the site has 2 pages
- **WHEN** the engine runs a site query with the filter `exp` `1-3`
- **THEN** `paramsOf()` gets 1 call
- **AND** `listRequest()` gets the parameters for page 1 and page 2
