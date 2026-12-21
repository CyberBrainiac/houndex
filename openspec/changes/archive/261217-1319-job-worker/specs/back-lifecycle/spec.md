# Delta for back-lifecycle

Shared data of the examples:

- The token `PROCESS_NAME` is `Back` in `AppModule` and `Worker` in `WorkerModule`.

## MODIFIED Requirements

### Requirement: Shutdown log

`ShutdownLog` SHALL log `<name> is stopping (<signal>)` with the context `Shutdown` when the stop starts, where `<name>` is the value of `PROCESS_NAME`. With no signal, the text SHALL be `<name> is stopping (app.close)`. It SHALL log `<name> stopped` with the context `Shutdown` when the stop ends.

#### Scenario: Start of a stop with a signal is logged

- **GIVEN** `PROCESS_NAME` is `Back`
- **WHEN** NestJS calls `beforeApplicationShutdown('SIGTERM')` of `ShutdownLog`
- **THEN** `Logger.log` is called one time with `Back is stopping (SIGTERM)` and the context `Shutdown`

#### Scenario: End of a stop is logged

- **GIVEN** `PROCESS_NAME` is `Back`
- **WHEN** NestJS calls `onApplicationShutdown('SIGTERM')` of `ShutdownLog`
- **THEN** `Logger.log` is called one time with `Back stopped` and the context `Shutdown`

#### Scenario: Start of a worker stop is logged

- **GIVEN** `PROCESS_NAME` is `Worker`
- **WHEN** NestJS calls `beforeApplicationShutdown('SIGTERM')` of `ShutdownLog`
- **THEN** `Logger.log` is called one time with `Worker is stopping (SIGTERM)` and the context `Shutdown`

#### Scenario: End of a worker stop is logged

- **GIVEN** `PROCESS_NAME` is `Worker`
- **WHEN** NestJS calls `onApplicationShutdown('SIGTERM')` of `ShutdownLog`
- **THEN** `Logger.log` is called one time with `Worker stopped` and the context `Shutdown`
