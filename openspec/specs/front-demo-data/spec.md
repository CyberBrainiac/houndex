# front-demo-data

## Purpose

Only the pages of the notifications and of the agent access work with demo data in the memory of the browser, until the back app has their endpoints. A person confirms each delete.

## Requirements

### Requirement: Demo store

`demoStore()` SHALL give the notification settings and the agent tokens of the browser, with the changes of the person. The data SHALL stay only in the memory of the page. On the Next server, `demoStore()` SHALL throw an error.

#### Scenario: Change stays until a reset

- **GIVEN** the code created an agent token with the name `Cursor`
- **WHEN** the code calls `listAgentTokens()`, then `resetDemoStore()`, then `listAgentTokens()`
- **THEN** the first list has the new token
- **AND** the second list has only the token of `demo-data.ts`

#### Scenario: Result is a copy

- **GIVEN** the code changed the name of an item in the result of `listAgentTokens()`
- **WHEN** the code calls `listAgentTokens()` again
- **THEN** the item has its first name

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

### Requirement: Notice of the demo data

The pages `/settings/notifications` and `/settings/agent-access` SHALL show the notice `Demo data: Houndex does not save the changes on this page yet.` in an element with `role="note"`. No other page SHALL show it.

#### Scenario: Page with demo data shows the notice

- **WHEN** a customer opens `/settings/notifications`, and then `/settings/agent-access`
- **THEN** each page shows the notice

#### Scenario: Page with real data has no notice

- **WHEN** a customer opens `/vacancies`
- **THEN** the page has no element with `role="note"`
