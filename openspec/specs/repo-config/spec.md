# repo-config

## Purpose

The repository has editor settings that agree with Git and Prettier.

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
