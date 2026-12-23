# Delta for front-demo-data

The archive also updates the purpose: only the pages of the notifications and of the agent access work with demo data.

## ADDED Requirements

### Requirement: Notice of the demo data

The pages `/settings/notifications` and `/settings/agent-access` SHALL show the notice `Demo data: Houndex does not save the changes on this page yet.` in an element with `role="note"`. No other page SHALL show it.

#### Scenario: Page with demo data shows the notice

- **WHEN** a customer opens `/settings/notifications`, and then `/settings/agent-access`
- **THEN** each page shows the notice

#### Scenario: Page with real data has no notice

- **WHEN** a customer opens `/vacancies`
- **THEN** the page has no element with `role="note"`

## MODIFIED Requirements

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
