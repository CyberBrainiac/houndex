# Delta for release

This capability is NEW. Its purpose: a commit of `main` gets to the server with no work by hand, and a broken version does not stay there.

Shared data of the examples:

- `scripts/release.test.mjs` (`node:test`) runs the scripts of `deploy/` with a temporary root folder. The programs `docker` and `pg_dump` are test programs that write each call to a file.
- The branch `main` of the test repository has the commits A, then B. The commit C is on another branch.
- "The deploy key sends `<text>`" means: the test starts `gate.sh` with `SSH_ORIGINAL_COMMAND=<text>`.
- "A runs" means: the file `release` has the commit A.
- `scripts/docker/restore.test.mjs` runs the scenarios of "Restore of a database copy" with a real PostgreSQL 18.

## ADDED Requirements

### Requirement: Accepted commits

`gate.sh` SHALL start a release only for a full commit SHA that is on the branch `main` of the repository. It SHALL run one release at a time. For each other text, it SHALL end with an error and SHALL start no program of Docker.

#### Scenario: Commit of main is accepted

- **WHEN** the deploy key sends the SHA of B
- **THEN** `gate.sh` ends with the exit code 0
- **AND** the file `release` has the SHA of B

#### Scenario: Other command is refused (SEC-05.13)

- **WHEN** the deploy key sends an empty text, then `bash`, then `<SHA of B>; id`
- **THEN** each run ends with the exit code 2
- **AND** `docker` gets no call

#### Scenario: Commit of another branch is refused (SEC-05.13)

- **WHEN** the deploy key sends the SHA of C
- **THEN** `gate.sh` ends with the exit code 4
- **AND** `docker` gets no call

#### Scenario: Second release at the same time is refused

- **GIVEN** a release runs
- **WHEN** the deploy key sends the SHA of B
- **THEN** `gate.sh` ends with the exit code 3

### Requirement: Steps of a release

`release.sh` SHALL do these steps in this order: get the images, copy the database, apply the migrations, start the containers of the site, start the worker, start the tunnel, load the Caddyfile, compare the version. After a failed step, it SHALL NOT do the next steps.

#### Scenario: Order of the steps

- **WHEN** the test runs `release.sh` with the SHA of B
- **THEN** the calls are `docker compose pull`, `pg_dump`, `docker compose run migrate`, `docker compose up --wait` for `back`, `front` and `caddy`, the same for `worker`, `docker compose up` for all containers, `caddy reload` and `GET /backend/health`, in this order
- **AND** each `docker compose` call has `HOUNDEX_COMMIT` with the SHA of B

#### Scenario: Failed migration keeps the old containers

- **GIVEN** `docker compose run migrate` ends with the exit code 1
- **WHEN** the test runs `release.sh` with the SHA of B
- **THEN** the script ends with an error
- **AND** `docker compose up` gets no call

#### Scenario: Wrong version is a failed release

- **GIVEN** `GET /backend/health` returns the version A
- **WHEN** the test runs `release.sh` with the SHA of B
- **THEN** the script ends with an error

### Requirement: Return to the previous version

After a failed release, `gate.sh` SHALL release the commit of the file `release` again and SHALL end with the exit code 1. It SHALL NOT change the file `release`. A closed SSH connection SHALL NOT stop a release.

#### Scenario: Broken version goes back

- **GIVEN** A runs, and the containers of B do not become healthy
- **WHEN** the deploy key sends the SHA of B
- **THEN** `gate.sh` runs `release.sh` with the SHA of A after it
- **AND** `gate.sh` ends with the exit code 1, and the file `release` has the SHA of A

#### Scenario: First release has no previous version

- **GIVEN** the file `release` does not exist, and the containers of A do not become healthy
- **WHEN** the deploy key sends the SHA of A
- **THEN** `gate.sh` ends with the exit code 1
- **AND** the file `release` does not exist

#### Scenario: Closed connection does not stop the release

- **GIVEN** a release of B runs
- **WHEN** the SSH connection closes
- **THEN** the release goes on, and the file `release` has the SHA of B at the end

#### Scenario: Older commit is a rollback

- **GIVEN** B runs
- **WHEN** the deploy key sends the SHA of A
- **THEN** `gate.sh` ends with the exit code 0
- **AND** the file `release` has the SHA of A

### Requirement: Database copies

Each release SHALL save a copy of the database before the migrations. The name SHALL have the UTC time and the first 12 characters of the commit. Only the owner SHALL be able to read the file. The server SHALL keep the 5 newest copies.

#### Scenario: Release saves a copy

- **WHEN** the test runs `release.sh` with the SHA of B
- **THEN** the folder `backups` has a new file with the first 12 characters of B in its name and the mode `600`
- **AND** the arguments of `pg_dump` do not have the password (SEC-07.1)

#### Scenario: Oldest copy goes away

- **GIVEN** the folder `backups` has 5 copies
- **WHEN** the test runs `release.sh`
- **THEN** the folder has 5 copies, and the oldest one is not there

#### Scenario: Failed copy stops the release

- **GIVEN** `pg_dump` ends with the exit code 1
- **WHEN** the test runs `release.sh`
- **THEN** the script ends with an error
- **AND** `docker compose run migrate` gets no call

### Requirement: Restore of a database copy

`restore.sh <file name>` SHALL stop `back` and `worker`, save a copy of the current data, and replace all data with the data of the file. When a step fails, the database SHALL keep its data.

#### Scenario: Restore brings the old data back

- **GIVEN** a copy, and then a new table and a deleted row
- **WHEN** the test runs `restore.sh` with the name of the copy
- **THEN** the row is there again, and the new table is not there
- **AND** the schema `pgboss` has its queues

#### Scenario: Broken file changes nothing

- **GIVEN** a copy file with only its first half
- **WHEN** the test runs `restore.sh` with its name
- **THEN** the script ends with an error
- **AND** the database has the same tables and rows as before

#### Scenario: File outside the folder is refused (SEC-03.11)

- **WHEN** the test runs `restore.sh ../secrets/postgres.env`
- **THEN** the script ends with an error
- **AND** `docker` gets no call

### Requirement: Server setup

`setup.sh` SHALL give the public key of the standard input only the command `gate.sh`. A second run SHALL replace the old deploy key and SHALL keep each other line of `authorized_keys`. The output SHALL have the value of `DEPLOY_KNOWN_HOSTS` and SHALL NOT have the content of a secret file.

#### Scenario: Deploy key has one command (SEC-05.13)

- **GIVEN** `authorized_keys` has the key of the developer
- **WHEN** the test runs `setup.sh` with a public key that ends with `\r\n`
- **THEN** `authorized_keys` has the line of the developer with no change
- **AND** it has one new line that starts with `restrict,command="/srv/houndex/bin/gate.sh" ssh-ed25519`, with no `\r`

#### Scenario: Second run replaces the key

- **GIVEN** `setup.sh` ran with the key K1
- **WHEN** the test runs `setup.sh` with the key K2
- **THEN** `authorized_keys` has K2 and does not have K1

#### Scenario: Output has no secret (SEC-07.1)

- **GIVEN** `postgres.env` has `POSTGRES_PASSWORD=secret-value-123`
- **WHEN** the test runs `setup.sh`
- **THEN** the output has a line that starts with `houndex ssh-ed25519`
- **AND** the output does not have `secret-value-123`
