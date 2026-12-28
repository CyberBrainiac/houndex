# shared-helpers

## Purpose

The shared package `@repo/shared` gives helpers that the back app and the front app both use: waits, header values, error names, white space, salary texts, IDs, and Kyiv local times and date texts. Each helper has its own unit test next to it.

Shared data of the examples:

- The tests import the helpers from the file of the helper in `packages/shared/src/utils/`.
- The tests of `wait()` use the fake timers of Vitest (`vi.useFakeTimers()`).
- `now` is `Date.parse('Mon, 07 Dec 2026 12:00:00 GMT')`.

## Requirements

### Requirement: Wait with a signal

`wait(ms, signal)` SHALL resolve after `ms` milliseconds. It SHALL reject with `signal.reason` when the signal aborts before or during the wait. After an abort, it SHALL stop its timer.

#### Scenario: Wait resolves after the time

- **WHEN** a unit test calls `wait(1000)`
- **THEN** the promise is not settled at 999 ms
- **AND** the promise resolves at 1000 ms

#### Scenario: Abort during the wait rejects

- **GIVEN** a unit test calls `wait(1000, controller.signal)`
- **WHEN** the test calls `controller.abort()` at 500 ms
- **THEN** the promise rejects with `controller.signal.reason`
- **AND** `vi.getTimerCount()` is 0

#### Scenario: Aborted signal rejects at once

- **GIVEN** the signal is aborted before the call
- **WHEN** a unit test calls `wait(1000, signal)`
- **THEN** the promise rejects with `signal.reason` at 0 ms

### Requirement: Retry-After value

`parseRetryAfter(value, now)` SHALL change a number of seconds to milliseconds. It SHALL change an HTTP date to the milliseconds from `now` to the date, and a date in the past to 0. It SHALL give `undefined` for `null` and for a value that is not valid.

#### Scenario: Seconds become milliseconds

- **WHEN** a unit test calls `parseRetryAfter('30', now)` and `parseRetryAfter(' 5 ', now)`
- **THEN** the results are `30000` and `5000`

#### Scenario: HTTP date gives the time from now

- **WHEN** a unit test calls `parseRetryAfter('Mon, 07 Dec 2026 12:00:30 GMT', now)`
- **THEN** the result is `30000`
- **AND** `parseRetryAfter('Mon, 07 Dec 2026 11:59:00 GMT', now)` is `0`

#### Scenario: Value that is not valid gives undefined

- **WHEN** a unit test calls `parseRetryAfter()` with `null`, `'soon'` and `''`
- **THEN** each result is `undefined`

### Requirement: Error type name

`errorType(error)` SHALL give the `name` of a `DOMException`. For each other error, it SHALL give the name of its class.

#### Scenario: DOMException gives its name

- **WHEN** a unit test calls `errorType(new DOMException('The request took too long.', 'TimeoutError'))`
- **THEN** the result is `'TimeoutError'`

#### Scenario: Error gives its class name

- **GIVEN** `class ParseError extends Error {}`
- **WHEN** a unit test calls `errorType(new ParseError('x'))` and `errorType(new TypeError('x'))`
- **THEN** the results are `'ParseError'` and `'TypeError'`

### Requirement: Collapse spaces

`collapseSpaces(text)` SHALL replace each run of white space characters with one space. It SHALL NOT remove the spaces at the start and at the end.

#### Scenario: Runs of spaces become one space

- **WHEN** a unit test calls `collapseSpaces('Node.js \t\n  developer')`
- **THEN** the result is `'Node.js developer'`

#### Scenario: Edge spaces stay

- **WHEN** a unit test calls `collapseSpaces('  qa  ')`
- **THEN** the result is `' qa '`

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

### Requirement: Kyiv local time

`parseKyivDateTime(text)` SHALL read a date and time with no offset (`YYYY-MM-DDTHH:mm:ss` with optional fractions of a second) as the local time of `Europe/Kyiv`, and return the same instant as a `Date`. It SHALL return `null` for a text with an offset or a text that is not a date.

#### Scenario: Winter time

- **WHEN** `parseKyivDateTime('2026-12-16T16:22:17.562600')` runs
- **THEN** the result is 2026-12-16T14:22:17.562Z

#### Scenario: Summer time

- **WHEN** `parseKyivDateTime('2026-07-01T12:00:00')` runs
- **THEN** the result is 2026-07-01T09:00:00.000Z

#### Scenario: Text with an offset is refused

- **WHEN** `parseKyivDateTime('2026-07-01T12:00:00+03:00')` and `parseKyivDateTime('yesterday')` run
- **THEN** both results are `null`

### Requirement: ID from a text

`parseId(text)` SHALL change a text of digits to a whole number from 1 to 2147483647. It SHALL give `null` for each other text.

#### Scenario: Digits become an ID

- **WHEN** a unit test calls `parseId('42')` and `parseId('2147483647')`
- **THEN** the results are `42` and `2147483647`

#### Scenario: Wrong ID gives null

- **WHEN** a unit test calls `parseId()` with `''`, `'0'`, `'-1'`, `'1.5'`, `'1e3'`, `' 1'`, `'abc'` and `'2147483648'`
- **THEN** each result is `null`

### Requirement: Kyiv date text

`formatKyivDate(iso)` SHALL give the day, the short month and the year of an ISO time in `Europe/Kyiv`. `formatKyivDateTime(iso)` SHALL also give the hour and the minute.

#### Scenario: Date text in winter

- **WHEN** a unit test calls the 2 helpers with `2026-12-22T08:05:00Z`
- **THEN** the results are `22 Dec 2026` and `22 Dec 2026, 10:05`

#### Scenario: Date text of the next day in Kyiv

- **WHEN** a unit test calls the 2 helpers with `2026-07-01T21:30:00Z`
- **THEN** the results are `2 Jul 2026` and `2 Jul 2026, 00:30`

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
