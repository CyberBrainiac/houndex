# Delta for djinni-adapter

## MODIFIED Requirements

### Requirement: Search request of Djinni

`DjinniAdapter.listRequest(siteQuery, cursor, params)` SHALL request `https://djinni.co/jobs/?all_keywords=<keyword>&search_type=basic-search` with the keyword URL-encoded. It SHALL append each site parameter in the given order, URL-encoded, and then `page=<cursor>` when the cursor is set.

#### Scenario: First page of a keyword

- **WHEN** `listRequest(query, null, [])` runs
- **THEN** the URL is `https://djinni.co/jobs/?all_keywords=node.js&search_type=basic-search`

#### Scenario: Next page of a keyword

- **WHEN** `listRequest(query, 2, [])` runs
- **THEN** the URL is `https://djinni.co/jobs/?all_keywords=node.js&search_type=basic-search&page=2`

#### Scenario: Djinni filters go to the URL

- **WHEN** `listRequest(query, 2, params)` runs with the parameters `exp_level` `2y` and `exp_level` `3y`
- **THEN** the URL is `https://djinni.co/jobs/?all_keywords=node.js&search_type=basic-search&exp_level=2y&exp_level=3y&page=2`
