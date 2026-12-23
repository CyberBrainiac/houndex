# job-worker

## Purpose

The worker is the second process of the back app. It runs the background jobs of the job handlers from pg-boss queues in PostgreSQL, with retries, schedules in Kyiv time, runs at the worker start and a graceful stop. The API sends jobs and checks for open jobs through a queue with no worker, which connects at its first use.

Shared data of the examples:

- `env` is a valid env with `DATABASE_URL` of change `261217-1318`.
- A unit test gives `QueueService` a fake pg-boss through `PG_BOSS_FACTORY`. The fake records each call.
- `TestJobHandler` (test helper) has the queue `test-job`, the options `{ retryLimit: 1, retryDelay: 0 }` and no schedule. Its `handle()` does what the test sets.
- A database test starts the worker with `TestJobHandler` on the test database and sends jobs with a second pg-boss object.
- `StartHandler` is a handler with the queue `test-start`. The test sets the result of its `needsRunAtStart()`.

## Requirements

### Requirement: Worker start

`bootstrapWorker()` SHALL check the env, make a NestJS application context of `WorkerModule` with no HTTP server, and log `Worker is running` with the context `Bootstrap`. A wrong env SHALL stop the start before the context exists.

#### Scenario: Worker starts with no HTTP server

- **WHEN** `bootstrapWorker()` runs with `env` and a fake pg-boss
- **THEN** the result is an application context with no HTTP server
- **AND** `Logger.log` is called with `Worker is running` and the context `Bootstrap`

#### Scenario: Wrong env stops the worker (SEC-07.3)

- **WHEN** `bootstrapWorker()` runs with an env with no `DATABASE_URL`
- **THEN** it rejects with an `EnvError`
- **AND** the fake pg-boss gets no `start()` call

### Requirement: Worker shutdown signals

The worker SHALL turn on the shutdown hooks of NestJS for `SIGTERM` and `SIGINT` only.

#### Scenario: Worker listens to SIGTERM and SIGINT

- **GIVEN** the process has N listeners of `SIGTERM` and N listeners of `SIGINT`
- **WHEN** `bootstrapWorker()` runs with `env` and a fake pg-boss
- **THEN** the process has N + 1 listeners of `SIGTERM` and N + 1 listeners of `SIGINT`

### Requirement: Queue connection

`QueueService` SHALL make one pg-boss object with the connection string `DATABASE_URL`, the schema `pgboss`, at most 3 connections and the application name `houndex-worker`. It SHALL start the object when the application starts.

#### Scenario: Queue gets the connection settings

- **WHEN** `QueueService` starts with `env`
- **THEN** `PG_BOSS_FACTORY` gets `connectionString` equal to `DATABASE_URL`, `schema: 'pgboss'`, `max: 3` and `application_name: 'houndex-worker'`
- **AND** the fake pg-boss gets one `start()` call

### Requirement: Queues of the handlers

For each job handler, `QueueService` SHALL create the queue with the options of the handler, or update the options of an existing queue. It SHALL then start one worker for the queue with one job at a time. Two handlers with the same queue name SHALL stop the start. A queue name that does not have 3 to 50 characters `a-z`, `0-9` and `-` SHALL stop the start.
The update SHALL NOT send the policy, because pg-boss cannot change the policy of a queue. A handler policy that is not the policy of the existing queue SHALL stop the start. `QueueService` SHALL create a dead letter queue before the queue that uses it.

#### Scenario: New queue gets the handler options

- **GIVEN** the fake pg-boss has no queue `test-job`
- **WHEN** `QueueService` starts with `TestJobHandler`
- **THEN** the fake gets `createQueue('test-job', { retryLimit: 1, retryDelay: 0 })`
- **AND** the fake gets `work('test-job', { localConcurrency: 1, batchSize: 1 }, <function>)`

#### Scenario: Existing queue gets new options

- **GIVEN** the fake pg-boss has the queue `test-job`
- **WHEN** `QueueService` starts with `TestJobHandler`
- **THEN** the fake gets `updateQueue('test-job', { retryLimit: 1, retryDelay: 0 })`
- **AND** the fake gets no `createQueue()` call

#### Scenario: Duplicate queue name stops the start

- **WHEN** `QueueService` starts with two handlers that have the queue `test-job`
- **THEN** the start rejects with an error that has `test-job`
- **AND** the fake gets no `work()` call

#### Scenario: Wrong queue name stops the start

- **WHEN** `QueueService` starts with a handler that has the queue `Test_Job`
- **THEN** the start rejects with an error that has `Test_Job`
- **AND** the fake gets no `createQueue()` call

#### Scenario: Changed queue policy stops the start

- **GIVEN** the fake pg-boss has the queue `test-job` with the policy `standard`
- **WHEN** `QueueService` starts with a handler that has the queue `test-job` and the policy `stately`
- **THEN** the start rejects with an error that has `test-job`
- **AND** the fake gets no `updateQueue()` call and no `work()` call

#### Scenario: Dead letter queue is created first

- **GIVEN** the fake pg-boss has no queue
- **WHEN** `QueueService` starts with a handler of `test-job` with `deadLetter: 'test-dead'`, and then a handler of `test-dead`
- **THEN** the fake gets `createQueue('test-dead', ...)` before `createQueue('test-job', ...)`

#### Scenario: Job runs in its handler

- **GIVEN** a database test with the worker and `TestJobHandler`
- **WHEN** the test sends a job with the data `{ n: 1 }` to `test-job`
- **THEN** `handle()` gets the data `{ n: 1 }` and an `AbortSignal`
- **AND** the job gets the state `completed`

### Requirement: Schedules in Kyiv time

`QueueService` SHALL set the schedule of each handler that has one, with the time zone `Europe/Kyiv`. It SHALL remove each schedule of a queue that no handler schedules.

#### Scenario: Scheduled handler gets a Kyiv schedule

- **GIVEN** a handler with the queue `test-cron` and the schedule `0 10 * * *`
- **WHEN** `QueueService` starts with the handler
- **THEN** the fake gets `schedule('test-cron', '0 10 * * *', {}, { tz: 'Europe/Kyiv' })`

#### Scenario: Schedule with no handler is removed

- **GIVEN** the fake pg-boss has a schedule of the queue `old-job`
- **WHEN** `QueueService` starts with `TestJobHandler` only
- **THEN** the fake gets `unschedule('old-job')`

### Requirement: Job errors

When `handle()` throws, `QueueService` SHALL log the error with the source `job` and the queue name as the location. It SHALL then throw the error again, so that the queue retries the job.
`QueueService` SHALL log each `error` event of pg-boss with the source `job` and the location `pg-boss`. With no listener, an `error` event stops the process.

#### Scenario: Job error is logged and thrown again

- **GIVEN** `handle()` of `TestJobHandler` throws `new Error('boom')`
- **WHEN** the fake pg-boss calls the work function of `test-job`
- **THEN** the error logger gets an `AppError` with `source: 'job'` and `location: 'test-job'`
- **AND** the work function rejects with the same error

#### Scenario: Queue error is logged

- **GIVEN** `QueueService` started
- **WHEN** the fake pg-boss emits `error` with `new Error('connection lost')`
- **THEN** the error logger gets an `AppError` with `source: 'job'` and `location: 'pg-boss'`

#### Scenario: Failed job runs again

- **GIVEN** a database test with the worker, and `handle()` throws on the first call only
- **WHEN** the test sends a job to `test-job`
- **THEN** `handle()` is called 2 times
- **AND** the job gets the state `completed`

### Requirement: Graceful stop of jobs

When the stop starts, `QueueService` SHALL stop pg-boss with a graceful stop of at most 20 seconds. The worker SHALL take no new job, and it SHALL let each active job end before the database pool closes.

#### Scenario: Stop has the graceful settings

- **WHEN** NestJS calls `beforeApplicationShutdown('SIGTERM')` of `QueueService`
- **THEN** the fake pg-boss gets `stop({ graceful: true, timeout: 20000, close: true })`

#### Scenario: Stop waits for the active job

- **GIVEN** a database test with the worker, and `handle()` ends 300 ms after it starts
- **AND** the job of the test is active
- **WHEN** the test calls `close()` of the worker context
- **THEN** `close()` resolves after `handle()` ends
- **AND** the job gets the state `completed`

### Requirement: Send-only queue in the API

`QueueModule.forApi(queues)` SHALL make one pg-boss object with at most 2 connections, the application name `houndex-api`, no supervision and no scheduler. It SHALL NOT connect when the back app starts, so the back app starts with no database. At the first send or the first `hasOpenJobs()`, it SHALL start pg-boss and create each given queue that is missing. It SHALL NOT change the options of an existing queue. After a failed start, the next call SHALL start pg-boss again.

#### Scenario: API queue settings

- **WHEN** the API queue starts with `env`
- **THEN** `PG_BOSS_FACTORY` gets `max: 2`, `application_name: 'houndex-api'`, `supervise: false` and `schedule: false`
- **AND** the fake pg-boss gets no `start()` call and no `work()` call

#### Scenario: Missing queue is created in the API

- **GIVEN** the fake pg-boss has the queue `scrape-site-dou` and no queue `scrape-site-djinni`
- **AND** the API queue has the definitions of both queues
- **WHEN** the API queue sends its first job
- **THEN** the fake gets `createQueue('scrape-site-djinni', <options>)` before the `send()` call
- **AND** the fake gets no `updateQueue()` call

#### Scenario: Failed start is tried again

- **GIVEN** the first `start()` of the fake pg-boss rejects
- **WHEN** the API queue sends two jobs, one after the other
- **THEN** the first send rejects
- **AND** the fake gets two `start()` calls and one `send()` call

#### Scenario: First read of the jobs starts the API queue

- **GIVEN** the fake pg-boss has no queue `scrape-site-dou`, and the API queue has its definition
- **WHEN** `hasOpenJobs('scrape-site-dou')` runs before the first send
- **THEN** the fake gets one `start()` call and `createQueue('scrape-site-dou', <options>)`
- **AND** the result is `false`

### Requirement: Open jobs of a queue

`QueueSender.hasOpenJobs(queue)` SHALL return `true` when the queue has one or more jobs with the state `created`, `retry` or `active`. Else it SHALL return `false`. It SHALL read the current jobs, not saved counts.

#### Scenario: Open job is found

- **GIVEN** the queue `test-job` has one job
- **WHEN** `hasOpenJobs('test-job')` runs while the job is `created`, then `active`, then `retry`
- **THEN** each result is `true`

#### Scenario: Ended job is not open

- **GIVEN** the queue `test-job` has a `completed` job and a `failed` job
- **WHEN** `hasOpenJobs('test-job')` runs
- **THEN** the result is `false`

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
