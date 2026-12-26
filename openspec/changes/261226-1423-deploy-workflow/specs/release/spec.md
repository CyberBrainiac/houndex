# Delta for release

Shared data of the examples:

- `scripts/ci-config.test.mjs` (`node:test`) reads `.github/workflows/ci.yml` and `.github/workflows/deploy.yml` of the repository.

## ADDED Requirements

### Requirement: Release after a merge

After a push to `main`, CI SHALL start the workflow `deploy.yml` with the commit SHA. CI SHALL NOT start it when a check fails, when an image is missing, or when the variable `DEPLOY_ENABLED` is not `true`.

#### Scenario: Release needs the images

- **WHEN** the test reads the job `deploy` of `ci.yml`
- **THEN** it needs the job `images`
- **AND** it starts `deploy.yml` on `main` with `commit=$GITHUB_SHA`

#### Scenario: Variable turns the release off

- **WHEN** the test reads the condition of the job `deploy`
- **THEN** it has `vars.DEPLOY_ENABLED == 'true'`

#### Scenario: Release job has one permission (SEC-06.8)

- **WHEN** the test reads the permissions of the job `deploy`
- **THEN** the only one is `actions: write`

### Requirement: Release by hand

`deploy.yml` SHALL release the commit of its input `commit`. It SHALL refuse a value that is not a full commit SHA before it connects to the server. One release SHALL run at a time, and a new one SHALL NOT cancel it. The workflow SHALL pass only when the public health route has the version of the commit.

#### Scenario: Wrong commit stops before the connection

- **WHEN** the first step of `deploy.yml` runs with `COMMIT` as an empty text, then `main`, then 39 characters `a`
- **THEN** each run ends with an error

#### Scenario: Running release is not cancelled

- **WHEN** the test reads `concurrency` of `deploy.yml`
- **THEN** the group is `deploy-production`, and `cancel-in-progress` is `false`

#### Scenario: Public address is checked last

- **WHEN** the test reads the steps of `deploy.yml`
- **THEN** the last step calls `https://houndex.online/backend/health` and compares the version with the commit

### Requirement: Safe connection to the server

`deploy.yml` SHALL read the address, the port, the key and the host key of the server only from the environment `production`. It SHALL refuse a server with another host key. It SHALL use no action of another person.

#### Scenario: Secrets come from the environment (SEC-07.1)

- **WHEN** the test reads `deploy.yml`
- **THEN** the job has the environment `production`
- **AND** the text has `secrets.DEPLOY_HOST`, `secrets.DEPLOY_PORT`, `secrets.DEPLOY_SSH_KEY` and `secrets.DEPLOY_KNOWN_HOSTS`, and no IP address

#### Scenario: Other host key is refused

- **WHEN** the test reads the `ssh` command
- **THEN** it has `StrictHostKeyChecking=yes` and `HostKeyAlias=houndex`

#### Scenario: Workflow uses no action (SEC-06.8)

- **WHEN** the test reads `deploy.yml`
- **THEN** it has no line with `uses:`
- **AND** it has a top-level `permissions` with no write right
