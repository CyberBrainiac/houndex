# Delta for shared-helpers

## ADDED Requirements

### Requirement: ID from a text

`parseId(text)` SHALL change a text of digits to a whole number from 1 to 2147483647. It SHALL give `null` for each other text.

#### Scenario: Digits become an ID

- **WHEN** a unit test calls `parseId('42')` and `parseId('2147483647')`
- **THEN** the results are `42` and `2147483647`

#### Scenario: Wrong ID gives null

- **WHEN** a unit test calls `parseId()` with `''`, `'0'`, `'-1'`, `'1.5'`, `'1e3'`, `' 1'`, `'abc'` and `'2147483648'`
- **THEN** each result is `null`
