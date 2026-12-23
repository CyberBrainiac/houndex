# Design — 261223-1016 Env file of the back app in development

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                   | Reason                                                                                                                                                                                |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DE1 | NEW `loadEnvFile()` loads `apps/back/.env` with `process.loadEnvFile()` of Node.js. `main.ts` and `bootstrapWorker()` call it before `parseEnv()`. This replaces the decision EV4 of change `261207-1139` for development. | Node.js reads the file, so the app needs no new package. The option `--env-file` of `nest start` stops the start when the file does not exist, because Node.js also reads the option. |
| DE2 | The function does nothing when `isDevelopment()` is false.                                                                                                                                                                 | Only `dev` and `dev:worker` set `NODE_ENV=development`. Outside development, the shell or the deploy sets the variables.                                                              |
| DE3 | The task `dev` of `turbo.json` lists the variables of both apps in `passThroughEnv`.                                                                                                                                       | Turborepo gives a task only the variables that `turbo.json` names. The task has no cache, so the variables need no hash (`env`).                                                      |
| DE4 | `apps/back/.env.example` has `DATABASE_URL=` with no value. Each optional variable is a comment with its default.                                                                                                          | `parseEnv()` refuses an empty value, and an empty `SCRAPER_SITES` has its own meaning: all sites off.                                                                                 |

## 2. Behavior of the tools

| Case                                          | Result                                                                         |
| --------------------------------------------- | ------------------------------------------------------------------------------ |
| The shell and the file have the same variable | Node.js keeps the value of the shell                                           |
| `apps/back/.env` does not exist               | `parseEnv()` names each required variable that is missing                      |
| The developer changes `apps/back/.env`        | The app reads the file again at the next restart of the watch mode             |
| `NEXT_PUBLIC_*` variables                     | Turborepo finds them for a Next.js app, so `passThroughEnv` does not list them |
