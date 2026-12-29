# Delta for happymonday-adapter

## ADDED Requirements

### Requirement: Plain text of Happy Monday

`toPosting(card)` SHALL give the title, the company, the cities and the categories as plain text with decoded special characters and single spaces.

#### Scenario: Title with a special character

- **WHEN** `toPosting()` runs with `job1` with the title `Engineering Manager  (R&amp;D)`
- **THEN** the draft has the title `Engineering Manager (R&D)`

#### Scenario: Company, city and category with a special character

- **WHEN** `toPosting()` runs with `job1` with the company `Smith &amp; Co`, the city `Bosnia &amp; Herzegovina` and the category `Data &amp; AI`
- **THEN** the draft has `companyName` `Smith & Co`, the cities `['Bosnia & Herzegovina']` and the categories `['data & ai']`
