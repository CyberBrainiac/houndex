# Delta for job-worker

Shared data of the examples:

- A unit test gives `QueueService` a fake pg-boss through `PG_BOSS_FACTORY` (change `261217-1319`).

## ADDED Requirements

### Requirement: Send-only queue in the API

`QueueModule.forApi(queues)` SHALL make one pg-boss object with at most 2 connections, the application name `houndex-api`, no supervision and no scheduler. It SHALL NOT connect when the back app starts, so the back app starts with no database. At the first send, it SHALL start pg-boss and create each given queue that is missing. It SHALL NOT change the options of an existing queue. After a failed start, the next send SHALL start pg-boss again.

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
