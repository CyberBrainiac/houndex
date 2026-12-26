# Delta for security-checks

Shared data of the examples:

- The tests call `runChecks(root)` with a temporary folder as `root`, except where a scenario names the repository.
- The temporary folder has `deploy/compose.yaml` with one correct service `caddy`, except for the lines that the scenario gives. Its image is `caddy:2.11.9-alpine@sha256:<64 hex characters>`.

## ADDED Requirements

### Requirement: Compose file checks

When `deploy/compose.yaml` exists, `runChecks()` SHALL give these errors:

| Rule      | Error when                                                                                                                  | File of the error        |
| --------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| SEC-05.12 | The file has `ports:`, `network_mode: host`, `privileged: true` or `docker.sock`.                                           | `deploy/compose.yaml`    |
| SEC-05.12 | The file has no `cap_drop: [ALL]` or no `no-new-privileges:true`.                                                           | `deploy/compose.yaml`    |
| SEC-06.15 | An `image:` line has no `@sha256:` digest, and its name does not start with `${HOUNDEX_IMAGES`.                             | `deploy/compose.yaml`    |
| SEC-06.14 | `.github/workflows/` exists, and `.github/dependabot.yml` has no `package-ecosystem: "docker-compose"` entry for `/deploy`. | `.github/dependabot.yml` |

#### Scenario: Published port is an error (SEC-05.12)

- **GIVEN** the service has `ports: ['80:80']`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-05.12` with the line of `ports`

#### Scenario: Docker socket is an error (SEC-05.12)

- **GIVEN** the service has the volume `/var/run/docker.sock:/var/run/docker.sock`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-05.12`

#### Scenario: Missing limits of the rights are an error (SEC-05.12)

- **GIVEN** the file has no `cap_drop`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-05.12`

#### Scenario: Compose image without a digest is an error (SEC-06.15)

- **GIVEN** the service has `image: caddy:2.11.9-alpine`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-06.15` with the file `deploy/compose.yaml`

#### Scenario: Compose file without update config is an error (SEC-06.14)

- **GIVEN** the folder has `.github/workflows/ci.yml`, and `.github/dependabot.yml` has no `docker-compose` entry
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-06.14` with the file `.github/dependabot.yml`

#### Scenario: Compose file of the repository passes (SEC-05.12)

- **WHEN** the test calls `runChecks()` with the root of the repository
- **THEN** the repository has `deploy/compose.yaml`
- **AND** the result has no error of `SEC-05.12`, `SEC-06.14` or `SEC-06.15`
