# Delta for security-checks

Shared data of the examples:

- The tests call `runChecks(root)` with a temporary folder as `root`, except where a scenario names the repository.
- The temporary folder has a `pnpm-workspace.yaml` that is correct except for the lines that the scenario gives.

## ADDED Requirements

### Requirement: Ignored audit warnings

For each entry of `auditConfig.ignoreGhsas` in `pnpm-workspace.yaml`, the line directly before the entry SHALL be a comment with a reason of 10 or more characters. `runChecks()` SHALL give an error of `SEC-06.6` with the line of each entry that has none.

#### Scenario: Ignored warning with no reason is an error (SEC-06.6)

- **GIVEN** `ignoreGhsas` has the entry `GHSA-aaaa-bbbb-cccc` with no comment before it
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-06.6` with the file `pnpm-workspace.yaml` and the line of the entry

#### Scenario: Ignored warning with a reason passes (SEC-06.6)

- **GIVEN** `ignoreGhsas` has the entry `GHSA-aaaa-bbbb-cccc` after the line `# No code calls the function with the hole.`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has no error of `SEC-06.6` for `pnpm-workspace.yaml`

#### Scenario: Ignored warnings of the repository have a reason (SEC-06.6)

- **WHEN** the test calls `runChecks()` with the root of the repository
- **THEN** the result has no error of `SEC-06.6`
