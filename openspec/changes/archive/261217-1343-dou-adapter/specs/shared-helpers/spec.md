# Delta for shared-helpers

## ADDED Requirements

### Requirement: Salary text

`parseSalaryText(text)` SHALL read a salary in the forms of change `261217-1343` `design.md` §4 and return `{ min, max, currency, period: 'month' }`. It SHALL return `null` for a text with no currency sign, with no number, or with `min` > `max`.

#### Scenario: Range in dollars

- **WHEN** `parseSalaryText('$3000–4500')` runs
- **THEN** the result is `{ min: 3000, max: 4500, currency: 'USD', period: 'month' }`

#### Scenario: Minimum only

- **WHEN** `parseSalaryText('від $1200')` runs
- **THEN** the result is `{ min: 1200, max: null, currency: 'USD', period: 'month' }`

#### Scenario: Hryvnias with spaces in the numbers

- **WHEN** `parseSalaryText('25 000–35 000 грн')` runs
- **THEN** the result is `{ min: 25000, max: 35000, currency: 'UAH', period: 'month' }`

#### Scenario: Text that is not a salary

- **WHEN** `parseSalaryText('Київ')` and `parseSalaryText('3000')` run
- **THEN** both results are `null`
