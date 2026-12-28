# Delta for job-worker

## ADDED Requirements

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

## MODIFIED Requirements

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
