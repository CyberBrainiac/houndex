# repo-config

## Purpose

The repository has editor settings that agree with Git and Prettier. Its Turborepo tasks give the apps their env variables and start them in the correct order.

Shared data of the examples:

For the requirement "Editor settings":

- The test reads the files of the repository root: `.editorconfig`, `.gitattributes`, `.prettierrc` and `apps/back/.prettierrc`.

## Requirements

### Requirement: Editor settings

`.editorconfig` SHALL give UTF-8, LF line ends, 2 spaces for each indent level and a final line end for each file. These settings SHALL agree with `.gitattributes` and with each `.prettierrc`. Markdown files SHALL keep the spaces at the end of a line.

#### Scenario: Editor line ends agree with Git

- **WHEN** the test reads `.editorconfig` and `.gitattributes`
- **THEN** the section `[*]` of `.editorconfig` has `end_of_line = lf`
- **AND** `.gitattributes` has `eol=lf`

#### Scenario: Editor indent agrees with Prettier

- **WHEN** the test reads `.editorconfig` and each `.prettierrc`
- **THEN** the section `[*]` has `indent_style = space` and `indent_size = 2`
- **AND** no `.prettierrc` has `useTabs: true` or a `tabWidth` other than 2
- **AND** `.editorconfig` has no `max_line_length`

#### Scenario: Markdown keeps the spaces at the end of a line

- **WHEN** the test reads `.editorconfig`
- **THEN** the section `[*.md]` has `trim_trailing_whitespace = false`

### Requirement: Env variables of the dev task

The task `dev` of `turbo.json` SHALL give the apps each variable of `apps/back/.env.example` and `apps/front/.env.example`. The list does not need the `NEXT_PUBLIC_*` variables, because Turborepo gives them to a Next.js app.

#### Scenario: Dev task passes the variables of both apps

- **GIVEN** the variable names of both `.env.example` files, with the names in comments and without the `NEXT_PUBLIC_*` names
- **WHEN** the test reads the task `dev` of `turbo.json`
- **THEN** `passThroughEnv` has each name

### Requirement: Env files in the build cache

The task `build` of `turbo.json` SHALL use the env files of an app for its cache key, also the files that Git ignores. A change of an env file SHALL start a new build.

#### Scenario: Build task reads the env files

- **WHEN** the test reads the task `build` of `turbo.json`
- **THEN** `inputs` has `$TURBO_DEFAULT$` and `.env*`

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
