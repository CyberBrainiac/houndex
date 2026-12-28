# repo-config — delta

## ADDED Requirements

### Requirement: Env files in the build cache

The task `build` of `turbo.json` SHALL use the env files of an app for its cache key, also the files that Git ignores. A change of an env file SHALL start a new build.

#### Scenario: Build task reads the env files

- **WHEN** the test reads the task `build` of `turbo.json`
- **THEN** `inputs` has `$TURBO_DEFAULT$` and `.env*`
