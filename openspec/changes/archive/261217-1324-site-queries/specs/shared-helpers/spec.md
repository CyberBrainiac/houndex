# Delta for shared-helpers

## ADDED Requirements

### Requirement: Collapse spaces

`collapseSpaces(text)` SHALL replace each run of white space characters with one space. It SHALL NOT remove the spaces at the start and at the end.

#### Scenario: Runs of spaces become one space

- **WHEN** a unit test calls `collapseSpaces('Node.js \t\n  developer')`
- **THEN** the result is `'Node.js developer'`

#### Scenario: Edge spaces stay

- **WHEN** a unit test calls `collapseSpaces('  qa  ')`
- **THEN** the result is `' qa '`
