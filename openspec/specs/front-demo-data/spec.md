# front-demo-data

## Purpose

The feature pages work with demo data in the memory of the browser until the back app has the endpoints. A person confirms each delete.

## Requirements

### Requirement: Demo store

`demoStore()` SHALL give the demo data of the browser with the changes of the person. The data SHALL stay only in the memory of the page. On the Next server, `demoStore()` SHALL throw an error.

#### Scenario: Change stays until a reset

- **GIVEN** the code created a search request with the keyword `vue`
- **WHEN** the code calls `listSearchRequests()`, then `resetDemoStore()`, then `listSearchRequests()`
- **THEN** the first list has the new search request
- **AND** the second list has only the search request of `demo-data.ts`

#### Scenario: Result is a copy

- **GIVEN** the code changed the keywords of an item in the result of `listSearchRequests()`
- **WHEN** the code calls `listSearchRequests()` again
- **THEN** the item has its first keywords

#### Scenario: No demo store on the Next server

- **GIVEN** the test runs in the environment `node`, with no `window`
- **WHEN** the code calls `demoStore()`
- **THEN** it throws an error

### Requirement: Second question before a delete

`ConfirmButton` SHALL call `onConfirm` only after a second click on the confirm button.

#### Scenario: First click asks the question

- **GIVEN** a `ConfirmButton` with the label `Delete` and the question `Delete this search request?`
- **WHEN** the person clicks `Delete`
- **THEN** the screen shows the question and the button `Keep`
- **AND** `onConfirm` is not called

#### Scenario: Second click confirms

- **GIVEN** the screen shows the question
- **WHEN** the person clicks the confirm button
- **THEN** `onConfirm` is called 1 time

#### Scenario: Keep closes the question

- **GIVEN** the screen shows the question
- **WHEN** the person clicks `Keep`
- **THEN** the screen shows only the first button
- **AND** `onConfirm` is not called
