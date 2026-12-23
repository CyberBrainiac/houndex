# repo-config — delta

## ADDED Requirements

### Requirement: Env variables of the dev task

The task `dev` of `turbo.json` SHALL give the apps each variable of `apps/back/.env.example` and `apps/front/.env.example`. The list does not need the `NEXT_PUBLIC_*` variables, because Turborepo gives them to a Next.js app.

#### Scenario: Dev task passes the variables of both apps

- **GIVEN** the variable names of both `.env.example` files, with the names in comments and without the `NEXT_PUBLIC_*` names
- **WHEN** the test reads the task `dev` of `turbo.json`
- **THEN** `passThroughEnv` has each name
