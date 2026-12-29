# Delta for dou-adapter

## ADDED Requirements

### Requirement: Places of a DOU title

`toPosting(card)` SHALL give only the places of the title as cities, with the rule TC2 of change `261229-1511` `design.md` §1. The other parts directly after the company SHALL be a part of the company name. `Україна` and `Ukraine` SHALL NOT be a city or a part of the company name.

#### Scenario: Legal form is a part of the company

- **WHEN** `toPosting()` runs with `item1` with the title `Senior Front-End Engineer в Svitla Systems, Inc., Київ, Львів, віддалено`
- **THEN** the draft has `companyName` `Svitla Systems, Inc.`, the cities `['Київ', 'Львів']` and `remote: true`

#### Scenario: Part with a number is a part of the company

- **WHEN** `toPosting()` runs with `item1` with the title `Backend Developer в Азов, 1 корпус НГУ, $600–2800`
- **THEN** the draft has `companyName` `Азов, 1 корпус НГУ` and the cities `[]`
- **AND** the salary `{ min: 600, max: 2800, currency: 'USD', period: 'month' }`

#### Scenario: Country is not a city

- **WHEN** `toPosting()` runs with `item1` with the title `Product Engineer в Ekreative, Ukraine, Черкаси`, and then with the title `Керівник відділу в IT SmartFlex, Україна, віддалено, Київ`
- **THEN** the drafts have `companyName` `Ekreative` and `IT SmartFlex`
- **AND** the cities `['Черкаси']` and `['Київ']`

#### Scenario: City of another country stays a city

- **WHEN** `toPosting()` runs with `item1` with the title `Sales Manager в Acme, Варшава (Польща), за кордоном`
- **THEN** the draft has `companyName` `Acme` and the cities `['Варшава (Польща)', 'за кордоном']`
