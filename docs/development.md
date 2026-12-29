# Development guide

This page describes how to work on Houndex on a local PC after the installation: the database, the session of the developer, the checks by hand and the containers. The commands run from the repository root.

- The installation on Windows and macOS, the core commands, the rules for branches and commits: [`README.md`](../README.md).
- The process from a specification to the code: [`openspec/README.md`](../openspec/README.md).
- The repository map, the code conventions, all commands and all env variables: [`openspec/project.md`](../openspec/project.md).

## Env files and packages

- `apps/back/.env`: the Prisma CLI, `pnpm dev` and `pnpm --filter back dev:worker` read this file. A variable of the shell wins over the file. The other commands, for example `start:prod`, read only the shell.
- `apps/front/.env.local`: `pnpm build` stops when `NEXT_PUBLIC_API_URL` is missing, because Next.js puts its value into the browser code at build time.
- `pnpm install` also makes the Prisma client of the back app in `apps/back/src/generated/` (not in Git).
- Node.js 26 does not include Corepack, so `corepack enable` does not work. Install pnpm with npm or with the [standalone script](https://pnpm.io/installation).
- For the Claude Code tools of this repository, see [`claude-code-tools-setup.md`](claude-code-tools-setup.md).

## Database

The back app and the worker use PostgreSQL 18 through Prisma 7. `scripts/dev-db/create-databases.sql` makes the role `houndex` and the databases `houndex` (development) and `houndex_test` (database tests). Each database has the built-in locale `C.UTF-8`, so the text order is the same on Windows, macOS and Linux.

`pnpm --filter back db:seed` pins the test site queries of the scraper (`node.js`, `react`, `qa` for each site) and writes the first site filter catalogs. A second run changes nothing.

The database tests (`*.db-spec.ts`) use the test database. Apply the migrations to it, then run the tests.

PowerShell:

```powershell
$env:DATABASE_URL = "postgresql://houndex:<password>@localhost:5432/houndex_test"
pnpm --filter back db:deploy
pnpm --filter back test:db
```

macOS:

```bash
export DATABASE_URL="postgresql://houndex:<password>@localhost:5432/houndex_test"
pnpm --filter back db:deploy
pnpm --filter back test:db
```

The variable stays in this terminal and wins over `apps/back/.env`. Close the terminal before you work on the development database again.

### Migrations

Each migration folder in `apps/back/prisma/migrations/` has `migration.sql` (up) and `down.sql` (rollback). `down.sql` undoes the change and deletes the row of the migration from `_prisma_migrations`, so that `db:deploy` can apply the migration again.

1. Change `apps/back/prisma/schema.prisma`.
2. Make and apply the migration on the development database: `pnpm --filter back db:migrate --name <slug>`.
3. Make the rollback file from the new schema to the schema of the last commit (Git Bash, from the repository root):

   ```bash
   git show HEAD:apps/back/prisma/schema.prisma > old-schema.prisma
   pnpm --filter back exec prisma migrate diff --from-schema prisma/schema.prisma --to-schema ../../old-schema.prisma --script --output prisma/migrations/<folder>/down.sql
   rm old-schema.prisma
   ```

4. Add this line at the end of `down.sql`:

   ```sql
   DELETE FROM "_prisma_migrations" WHERE "migration_name" = '<folder>';
   ```

5. Check the rollback on the test database: run `pnpm --filter back exec prisma db execute --file prisma/migrations/<folder>/down.sql`, then apply the migration again with `pnpm --filter back db:deploy`.

In production, the image target `migrate` (section ["Docker"](#docker)) runs `prisma migrate deploy` before the new containers start. To roll back the last migration, run its `down.sql` with `prisma db execute --file`, then deploy the code of the commit before the migration.

## Start of the apps

With `pnpm dev`, the front app starts when `GET /health` of the back app answers. After 60 seconds with no answer, it starts with a warning. Read the log of `back:dev` then. `pnpm --filter back dev` and `pnpm --filter front dev` start one app only.

## Sign in in development

The app has no real sign-in yet, so the endpoints of a customer and of an admin return `401 Unauthorized`. In development, one token gives the session of the developer, with the role `admin`:

1. Make a token:

   ```bash
   node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
   ```

2. Add the line `DEV_ADMIN_TOKEN=<token>` to `apps/back/.env` and to `apps/front/.env.local`, and start `pnpm dev` again.
3. Open <http://localhost:3001/sign-in> and click `Continue as the developer`. The back app makes the account `Developer`.
4. To call the back app with no browser, send the token with each request (in PowerShell, write `curl.exe`):

   ```bash
   curl http://localhost:3000/admin/scrape-status -H "Authorization: Bearer <token>"
   ```

## Start the scraper by hand

The scraper starts at 10:00 and 18:00 Kyiv time. The admin can also start it with one request:

1. Pin the test site queries one time: `pnpm --filter back db:seed`.
2. Start the back app with `pnpm dev`, and the worker in a second terminal with `pnpm --filter back dev:worker`.
3. Start a cycle:

   ```bash
   curl -X POST http://localhost:3000/admin/scrape-cycles -H "Authorization: Bearer <token>"
   ```

4. Read the progress with `GET /admin/scrape-status`.

The response is `409 Conflict` while a scrape waits or runs. With no worker, the jobs wait until it starts. `SCRAPER_SITES=dou` in `apps/back/.env` limits a test to one site.

## Check the search flow

These steps check the way from a new search request to the vacancies of the feed, on the real sites:

1. Do the steps 1 and 2 of ["Sign in in development"](#sign-in-in-development). Add the line `SCRAPER_SAVE_PAGES=true` to `apps/back/.env`: the worker then saves each page of a site in `apps/back/scraped-pages/`.
2. Apply the migrations and the seed: `pnpm --filter back db:deploy`, then `pnpm --filter back db:seed`.
3. Start `pnpm dev`, and in a second terminal `pnpm --filter back dev:worker`.
4. Open <http://localhost:3001/sign-in> and click `Continue as the developer`.
5. Create a search request with one keyword, for example `nestjs`, and click `Open vacancies`.
6. Wait until the progress goes away. The feed has the vacancies.
7. Delete the search request and create it again. The feed has the vacancies at once, and the worker log has no new run: the data of a keyword is fresh for 16 hours.

| Problem                                         | Place to look                                                                                                                                                                     |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| After the button, the sign-in page opens again. | The tokens of the 2 env files are not equal.                                                                                                                                      |
| The progress does not change.                   | The worker does not run (step 3), or a cycle runs now: <http://localhost:3001/admin/scrape-status>.                                                                               |
| `The last search on <site> did not work.`       | The page `/admin/scrape-status` has the kind of the error. Then read the worker log and the last file in `apps/back/scraped-pages/<site>/`.                                       |
| The search is done, and the feed is empty.      | The pages in `apps/back/scraped-pages/`. A vacancy older than 14 days does not show, and `vacancy_posting` has it. The excluded words and the minimum salary also hide vacancies. |
| A vacancy has wrong data.                       | The saved page of its site, and the adapter in `apps/back/src/scrape/sites/<site>/`.                                                                                              |

## Check the email digest

The worker sends the digest each day at 19:00 Kyiv time. These steps show it at once.

**How it looks**, with example data and no database:

```bash
pnpm --filter back email:preview
```

Then open `apps/back/email-preview/digest.html` in a browser.

**The whole way with a real email:**

1. Do the steps of ["Check the search flow"](#check-the-search-flow), so that the feed has vacancies that you did not open.
2. Open <http://localhost:3001/settings/notifications>, check `Send the digest to my email` and click `Save`.
3. Run this SQL on the development database, with your address. The developer account has an example address, and a digest has only the vacancies found after you turned it on:

   ```sql
   UPDATE app_user SET email = '<your address>' WHERE email = 'developer@houndex.example';
   UPDATE notification_setting SET email_digest_since = now() - interval '7 days';
   ```

4. Add your key to `apps/back/.env`: `RESEND_API_KEY=<key>`. With no key, the next step writes only a log line and sends nothing.
5. Send the digest:

   ```bash
   pnpm --filter back email:digest
   ```

A customer gets one digest a day at most. To send one more today, delete the rows first: `DELETE FROM email_digest;`. When the log says `0 sent`, there is no new vacancy: the last 5 minutes before the run do not count.

## Docker

Build the three images of the server and test them. The test starts the containers of `deploy/compose.yaml` with an empty PostgreSQL:

```bash
pnpm docker:build
```

```bash
pnpm test:docker
```

CI does the same for each pull request. After a merge into `main`, CI also pushes the images to `ghcr.io/cyberbrainiac`, with the commit SHA as the tag ([`deployment.md`](deployment.md)).

To run one app alone, build its Dockerfile (`apps/back/Dockerfile`, `apps/front/Dockerfile`) from the repository root. Next.js puts `NEXT_PUBLIC_API_URL` into the front code at build time, so it is a build argument, and each API URL needs its own front image.

```bash
docker build -f apps/back/Dockerfile -t template-back .
```

```bash
docker build -f apps/front/Dockerfile --build-arg NEXT_PUBLIC_API_URL=https://api.example.com -t template-front .
```

Run the images. Give the env variables of `apps/back/.env.example` with `-e`. The front image enforces the CSP (`CSP_MODE=enforce`).

```bash
docker run --rm -p 3000:3000 -e DATABASE_URL=postgresql://<user>:<password>@<host>:5432/houndex -e CORS_ORIGIN=https://app.example.com -e APP_VERSION=1.0.0 template-back
```

```bash
docker run --rm -p 3001:3001 template-front
```

The target `migrate` of the back image applies the migrations. Run it before a new back image starts:

```bash
docker build -f apps/back/Dockerfile --target migrate -t template-back-migrate .
```

```bash
docker run --rm -e DATABASE_URL=postgresql://<user>:<password>@<host>:5432/houndex template-back-migrate
```

## Dependency updates

Dependabot (`.github/dependabot.yml`) opens update pull requests to `development` each Monday: one group for the minor and patch versions of npm, one pull request for each major version, one group for the GitHub Actions, one group for the base images of the Dockerfiles and one group for the images of `deploy/compose.yaml`. CI checks each pull request. Read the changelog of a major version and the lockfile diff before the merge (SEC-06.11 in [`security.md`](security.md)).
