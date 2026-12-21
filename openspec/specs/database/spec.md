# database

## Purpose

The back app reads and writes PostgreSQL through one Prisma client with a small pool. It starts with no database and closes the pool when it stops.

Shared data of the examples:

- The unit test of `PrismaService` replaces `PrismaPg` with a mock and reads the settings that it gets.
- The env of the unit and e2e tests has `DATABASE_URL=postgresql://test:test@127.0.0.1:1/test`. Port 1 is closed.
- A database test (`test:db`) gets `DATABASE_URL` of the test database `houndex_test`.

## Requirements

### Requirement: Pool settings

`PrismaService` SHALL connect through `PrismaPg` with these settings: the connection string `DATABASE_URL`, at most `DATABASE_POOL_MAX` connections, a connect timeout of 5000 ms and an idle timeout of 30000 ms.

#### Scenario: Pool gets the env settings

- **GIVEN** the env has `DATABASE_POOL_MAX=7`
- **WHEN** the test makes a `PrismaService`
- **THEN** `PrismaPg` gets `connectionString` equal to `DATABASE_URL` and `max: 7`
- **AND** `PrismaPg` gets `connectionTimeoutMillis: 5000` and `idleTimeoutMillis: 30000`

### Requirement: Statement timeout

Each database session of `PrismaService` SHALL have a statement timeout of 30 seconds.

#### Scenario: Pool sets the statement timeout

- **WHEN** the test makes a `PrismaService`
- **THEN** `PrismaPg` gets `statement_timeout: 30000`

#### Scenario: Session has the statement timeout

- **GIVEN** a database test with a `PrismaService`
- **WHEN** the test runs `SHOW statement_timeout`
- **THEN** the result is `30s`

### Requirement: Query through the client

`PrismaService` SHALL send queries to the database of `DATABASE_URL`.

#### Scenario: Simple query returns a row

- **GIVEN** a database test with a `PrismaService`
- **WHEN** the test runs `SELECT 1 AS one` with `$queryRaw`
- **THEN** the result is one row with `one` equal to 1

### Requirement: Start with no database

The back app SHALL start when the database does not answer. `PrismaService` SHALL NOT connect before the first query.

#### Scenario: Health route answers with no database

- **GIVEN** `DATABASE_URL` points to a closed port
- **WHEN** `createTestApp()` builds the app and the client sends `GET /health`
- **THEN** the client gets `200`

#### Scenario: No connection at start

- **GIVEN** a spy on `$connect` of `PrismaService`
- **WHEN** `createTestApp()` builds the app
- **THEN** the spy is not called

### Requirement: Pool closes at the stop

`PrismaService` SHALL close its pool in `onApplicationShutdown()`.

#### Scenario: Stop closes the pool

- **GIVEN** a `PrismaService` with a spy on `$disconnect`
- **WHEN** NestJS calls `onApplicationShutdown('SIGTERM')`
- **THEN** `$disconnect` is called one time

#### Scenario: Pool closes after the running request

- **GIVEN** the app has a spy on `$disconnect` of `PrismaService`
- **AND** the client sent `GET /probe/slow`
- **WHEN** the test calls `app.close()` 50 ms after the request
- **THEN** the spy is called after the client gets the response

### Requirement: Database locale

Each database of the project SHALL have the encoding `UTF8` and the built-in locale `C.UTF-8`, so that the text order is the same on each host.

#### Scenario: Test database has the built-in locale

- **GIVEN** a database test with a `PrismaService`
- **WHEN** the test reads `datlocprovider`, `datlocale` and `pg_encoding_to_char(encoding)` of the current database from `pg_database`
- **THEN** the result is `b`, `C.UTF-8` and `UTF8`
