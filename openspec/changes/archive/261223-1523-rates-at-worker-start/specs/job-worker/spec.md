# Delta for job-worker

Shared data of the examples:

- `StartHandler` is a handler with the queue `test-start`. The test sets the result of its `needsRunAtStart()`.

## ADDED Requirements

### Requirement: Run at the worker start

After `QueueService` sets the schedules, it SHALL call `needsRunAtStart()` of each handler that has this method. When the result is `true` and the queue has no open job, it SHALL send one job with the data `{}` to the queue. An error of the check or of the send SHALL NOT stop the start. `QueueService` SHALL log it with the source `job` and the queue name as the location.

#### Scenario: Handler gets a job at the start

- **GIVEN** `needsRunAtStart()` gives `true`, and the queue `test-start` has no job
- **WHEN** `QueueService` starts with `StartHandler`
- **THEN** the fake gets one `send('test-start', {})` call after the `work()` call of the queue

#### Scenario: Handler needs no run

- **GIVEN** `needsRunAtStart()` gives `false`
- **WHEN** `QueueService` starts with `StartHandler`
- **THEN** the fake gets no `send()` call

#### Scenario: Handler with no start check

- **WHEN** `QueueService` starts with `TestJobHandler`
- **THEN** the fake gets no `send()` call

#### Scenario: Open job stops the second job

- **GIVEN** `needsRunAtStart()` gives `true`, and the queue `test-start` has a job with the state `retry`
- **WHEN** `QueueService` starts with `StartHandler`
- **THEN** the fake gets no `send()` call

#### Scenario: Failed check does not stop the start

- **GIVEN** `needsRunAtStart()` throws `new Error('boom')`
- **WHEN** `QueueService` starts with `StartHandler`
- **THEN** the start resolves, and the fake gets no `send()` call
- **AND** the error logger gets an `AppError` with `source: 'job'` and `location: 'test-start'`
