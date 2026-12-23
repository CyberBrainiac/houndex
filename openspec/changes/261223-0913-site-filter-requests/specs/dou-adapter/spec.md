# Delta for dou-adapter

## MODIFIED Requirements

### Requirement: Search request of DOU

`DouAdapter.listRequest(siteQuery, cursor, params)` SHALL request `https://jobs.dou.ua/vacancies/feeds/?search=<keyword>` with the keyword URL-encoded. It SHALL append each site parameter in the given order, URL-encoded.

#### Scenario: Keyword goes to the search parameter

- **WHEN** `listRequest(query, null, [])` runs
- **THEN** the URL is `https://jobs.dou.ua/vacancies/feeds/?search=node.js`

#### Scenario: Keyword with special characters is encoded

- **WHEN** `listRequest()` runs with the keyword `c# & .net`
- **THEN** the URL is `https://jobs.dou.ua/vacancies/feeds/?search=c%23+%26+.net`

#### Scenario: DOU filters go to the URL

- **WHEN** `listRequest(query, null, params)` runs with the parameters `exp` `1-3` and `remote` with an empty value
- **THEN** the URL is `https://jobs.dou.ua/vacancies/feeds/?search=node.js&exp=1-3&remote=`

#### Scenario: Value cannot add a parameter

- **WHEN** `listRequest(query, null, params)` runs with the parameter `city` `Київ&search=x`
- **THEN** the URL has one parameter `search` with the value `node.js`
