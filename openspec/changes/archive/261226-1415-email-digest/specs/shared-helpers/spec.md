# Delta for shared-helpers

## ADDED Requirements

### Requirement: Escaped HTML

`escapeHtml(text)` SHALL replace each `&`, `<`, `>`, `"` and `'` with a character reference. The result SHALL be safe as the text of an element and as the value of an attribute in quotes.

#### Scenario: Special characters are escaped

- **WHEN** the code calls `escapeHtml()` with `<a href="x">Tom's & Co</a>`
- **THEN** the result has no `<`, `>`, `"` or `'`
- **AND** a parser of the HTML gives the first text back

#### Scenario: Other characters stay

- **WHEN** the code calls `escapeHtml()` with `Розробник C++ 🚀`
- **THEN** the result is `Розробник C++ 🚀`

### Requirement: Day in Kyiv

`kyivDay(date)` SHALL give the date of a time in `Europe/Kyiv` as `YYYY-MM-DD`.

#### Scenario: Evening in UTC is the next day in Kyiv

- **WHEN** the code calls `kyivDay()` with `2026-12-26T22:30:00Z` and `2026-07-01T20:59:00Z`
- **THEN** the results are `2026-12-27` and `2026-07-01`
