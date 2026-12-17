# Delta for job-worker

Shared data of the examples:

- A unit test gives `QueueService` a fake pg-boss through `PG_BOSS_FACTORY` (change `261217-1319`).

## ADDED Requirements

### Requirement: Send-only queue in the API

`QueueModule.forApi(queues)` SHALL make one pg-boss object with at most 2 connections, the application name `houndex-api`, no supervision and no scheduler. It SHALL create each given queue that is missing, and SHALL NOT change the options of an existing queue.

#### Scenario: API queue settings

- **WHEN** the API queue starts with `env`
- **THEN** `PG_BOSS_FACTORY` gets `max: 2`, `application_name: 'houndex-api'`, `supervise: false` and `schedule: false`
- **AND** the fake pg-boss gets no `work()` call

#### Scenario: Missing queue is created in the API

- **GIVEN** the fake pg-boss has the queue `scrape-site-dou` and no queue `scrape-site-djinni`
- **WHEN** the API queue starts with the definitions of both queues
- **THEN** the fake gets `createQueue('scrape-site-djinni', <options>)`
- **AND** the fake gets no `updateQueue()` call
