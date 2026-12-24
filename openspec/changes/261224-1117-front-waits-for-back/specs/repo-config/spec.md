# repo-config — delta

## ADDED Requirements

### Requirement: Start order of the dev task

`pnpm dev` SHALL start the front app after `GET /health` of the back app returns a successful response. The address of the back app SHALL be `NEXT_PUBLIC_API_URL`, or `http://localhost:3000` when it is not set. After 60 seconds with no successful response, `pnpm dev` SHALL show a warning and start the front app. `pnpm --filter front dev` SHALL NOT wait.

#### Scenario: Front dev task waits for the back app

- **WHEN** the test reads `apps/front/turbo.json` and `apps/front/package.json`
- **THEN** `dependsOn` of the task `dev` has `^build` and `wait:back`
- **AND** the script `wait:back` runs `scripts/wait-for-back.mjs`
- **AND** the script `dev` does not run it

#### Scenario: Wait ends when the health route answers

- **GIVEN** a server that returns `503` for the first 2 requests and `200` after them
- **WHEN** `waitForBack()` runs with the URL of the server
- **THEN** the result is `true` after 3 requests to `GET /health`

#### Scenario: Wait ends at the time limit

- **GIVEN** no server listens on the address
- **WHEN** `waitForBack()` runs with a time limit of 100 ms
- **THEN** the result is `false`

#### Scenario: Wait command uses the API URL of the front app

- **GIVEN** `NEXT_PUBLIC_API_URL` is the URL of a server that returns `200`
- **WHEN** the command `node scripts/wait-for-back.mjs` runs
- **THEN** the server gets `GET /health`
- **AND** the command ends with the exit code 0
