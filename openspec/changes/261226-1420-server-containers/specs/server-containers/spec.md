# Delta for server-containers

This capability is NEW. Its purpose: one compose file runs both apps, the worker and Caddy on the server, behind the Cloudflare tunnel.

Shared data of the examples:

- `scripts/docker/stack.test.mjs` (`node:test`) runs the scenarios with `deploy/compose.yaml` and `scripts/docker/stack.compose.yaml`. The images come from `pnpm docker:build`.
- The test starts an empty PostgreSQL, runs `migrate`, and starts `back`, `worker`, `front` and `caddy`. It does not start `cloudflared`.
- Each request goes to Caddy. The test is in the place of `cloudflared`: it sets `CF-Connecting-IP` as Cloudflare does.
- `HOUNDEX_COMMIT` is `1111111111111111111111111111111111111111`.

## ADDED Requirements

### Requirement: Paths of the site

Caddy SHALL send a request with a path that starts with `/backend/` to the back app, without the prefix `/backend`. It SHALL send each other request to the front app with the same path.

#### Scenario: API path reaches the back app

- **WHEN** a client sends `GET /backend/health`
- **THEN** the response is `200` with `data.status: 'ok'`

#### Scenario: Other path reaches the front app

- **WHEN** a client sends `GET /`
- **THEN** the response is `200` with an HTML page
- **AND** the response has the header `Content-Security-Policy`

#### Scenario: CSP report reaches the front app (SEC-10.8)

- **WHEN** a browser sends `POST /api/csp-report` with a correct CSP report
- **THEN** the front app returns `204`

### Requirement: Client IP address behind the tunnel

The back app SHALL count the requests of the rate limit for the address in `CF-Connecting-IP`. A value of `X-Forwarded-For` from the client SHALL NOT change the counted address.

#### Scenario: Changed X-Forwarded-For gives no new limit (SEC-09.8)

- **WHEN** a client sends `GET /backend/me` 101 times in one minute with `CF-Connecting-IP: 203.0.113.7` and another `X-Forwarded-For` each time
- **THEN** the first 100 responses are `401`
- **AND** the last response is `429`

#### Scenario: Other client has its own limit (SEC-09.8)

- **GIVEN** the client `203.0.113.7` gets `429`
- **WHEN** a client sends `GET /backend/me` with `CF-Connecting-IP: 203.0.113.8`
- **THEN** the response is `401`

### Requirement: Worker container

The service `worker` SHALL run the worker of the back image with no HTTP server and no health check.

#### Scenario: Worker runs

- **WHEN** the test starts the containers with `docker compose up --wait`
- **THEN** the command ends with the exit code 0
- **AND** the log of `worker` has `Worker is running`

### Requirement: Request during a restart

When the container of the app does not answer, Caddy SHALL hold the request for up to 20 seconds. It SHALL send the request when the container answers again.

#### Scenario: Request waits for the back app

- **GIVEN** the container `back` starts again
- **WHEN** a client sends `GET /backend/health`
- **THEN** the response is `200`

### Requirement: Settings of the containers

`GET /health` SHALL give `HOUNDEX_COMMIT` as the version. Compose SHALL NOT start with no `HOUNDEX_COMMIT`.

#### Scenario: Version is the commit

- **WHEN** a client sends `GET /backend/health`
- **THEN** `data.version` is `1111111111111111111111111111111111111111`

#### Scenario: Missing commit stops the start

- **GIVEN** `HOUNDEX_COMMIT` is not set
- **WHEN** the test runs `docker compose config`
- **THEN** the command fails with a message that has `HOUNDEX_COMMIT`
