# Design — 261217-1319 Worker process and job queue

## 1. Decisions

| ID   | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                   | Reason                                                                                                                                                                                                                                                                                                |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| JW1  | NEW `worker-bootstrap.ts` exports `bootstrapWorker()`. It calls `parseEnv()`, makes `NestFactory.createApplicationContext(WorkerModule, { logger: createLogger(LOG_FORMAT) })`, turns on the shutdown hooks for `SIGTERM` and `SIGINT`, calls `init()` and logs `Worker is running` with the context `Bootstrap`. `worker.ts` registers the process error handlers and calls `bootstrapWorker()`, with `handleStartupError()` on an error. | An application context has the dependency injection and the lifecycle hooks of NestJS but no HTTP server, no port and no guards. A function apart from `worker.ts` can be tested.                                                                                                                     |
| JW2  | NEW `WorkerModule` imports `DatabaseModule` and `QueueModule.forWorker(handlers)`. `handlers` is one array in `worker.module.ts`. An item is a handler class, or a factory provider (`{ provide, useFactory, inject }`) when one class serves more than one queue, for example one queue for each site. Each feature that adds a job adds its item to this array.                                                                          | One file shows all jobs of the worker. NestJS has no multi-provider, and a discovery decorator hides the list.                                                                                                                                                                                        |
| JW3  | `QueueService` owns one `PgBoss` with `connectionString` = `DATABASE_URL`, `schema: 'pgboss'`, `max: 3`, `application_name: 'houndex-worker'`. It calls `start()` in `onApplicationBootstrap()`. Supervision and the scheduler stay on (the pg-boss defaults).                                                                                                                                                                             | `start()` creates and migrates the schema `pgboss` under an advisory lock. Prisma reads only the schema `public`, so it does not see the pg-boss tables. Connection budget: `261217-1318-database-access/design.md` §3.                                                                               |
| JW4  | The dependency `pg-boss` with the range `^12.42.0`. A factory token `PG_BOSS_FACTORY` makes the `PgBoss` object, so a unit test gives a fake.                                                                                                                                                                                                                                                                                              | pg-boss 12 needs PostgreSQL 13 or later and Node.js 22.12 or later. It has cron with a time zone, retries, singleton keys, heartbeats and a dead-letter queue (`docs/scraper-architecture.md` §3).                                                                                                    |
| JW5  | NEW interface `JobHandler<T>`: `queue` (name), `queueOptions` (the pg-boss queue options: `policy`, `retryLimit`, `retryDelay`, `retryBackoff`, `expireInSeconds`, `heartbeatSeconds`, `deadLetter`), optional `schedule` (`cron`), and `handle(job)`. `job` has `id`, `data` and `signal` (an `AbortSignal`). A queue name has 3 to 50 characters `a-z`, `0-9` and `-`.                                                                   | Each handler sets the queue options that its job needs, for example a long `expireInSeconds` for a site job. The signal lets a long job stop between steps.                                                                                                                                           |
| JW6  | At start, for each handler: `createQueue()` when the queue does not exist, else `updateQueue()` with the options of the handler, without `policy`. Then `work(queue, { localConcurrency: 1, batchSize: 1 }, ...)`. Two handlers with the same queue name, a wrong queue name or a policy that is not the policy of the existing queue stop the start with an error. The queues with no `deadLetter` come first.                            | The code is the source of truth of the queue options, also after a change of a value. One job at a time for each queue keeps the pacing simple. A duplicate name is a bug. `updateQueue()` throws when it gets `policy`: a new policy needs a new queue. `createQueue()` needs the dead letter queue. |
| JW7  | A handler with `schedule` gets `schedule(queue, cron, {}, { tz: 'Europe/Kyiv' })`. At start, `QueueService` reads `getSchedules()` and calls `unschedule()` for each queue that no handler schedules.                                                                                                                                                                                                                                      | The schedules of the product are in Kyiv time (MVP-04). pg-boss keeps a schedule in the database, so a removed or renamed handler would run forever with no clean-up.                                                                                                                                 |
| JW8  | `QueueService` wraps each `handle()`. When it throws, the wrapper calls `logError(toAppError(error, { source: 'job', location: <queue> }))` and throws the error again. pg-boss then sets the job to `retry` or `failed`. A listener of the pg-boss event `error` calls `logError(toAppError(error, { source: 'job', location: 'pg-boss' }))`.                                                                                             | One log format for all errors (`docs/backend-error-handling.md`). The queue owns the retry. pg-boss emits `error` for a failed maintenance or a lost connection, and an `error` event with no listener stops the process.                                                                             |
| JW9  | `QueueService.beforeApplicationShutdown()` calls `stop({ graceful: true, timeout: 20000, close: true })`. pg-boss stops the polling, waits for the active jobs and aborts their `signal` after 20 s.                                                                                                                                                                                                                                       | NestJS runs `onApplicationShutdown()` (where `PrismaService` closes its pool, DB7) after this hook ends, so a job keeps its database to the end. 20 s stays below the stop time of the container (§3).                                                                                                |
| JW10 | MODIFIED `ShutdownLog`: the text starts with the process name of the token `PROCESS_NAME`: `Back` in `AppModule`, `Worker` in `WorkerModule`.                                                                                                                                                                                                                                                                                              | The log of the worker must not say `Back is stopping`. One class for both processes.                                                                                                                                                                                                                  |
| JW11 | NEW back scripts: `dev:worker` (`nest start --watch --entryFile worker` with `NODE_ENV=development`) and `start:worker` (`node --disable-proto=delete dist/worker.js`). The image is the back image; a deploy starts the worker with the command `node --disable-proto=delete apps/back/dist/worker.js`.                                                                                                                                   | Same code, same image, another start command (`docs/scraper-architecture.md` §5.2). `nest build` compiles each file of `src/`, so `dist/worker.js` exists with no new build step.                                                                                                                     |

## 2. Start and stop

```mermaid
sequenceDiagram
  participant W as bootstrapWorker()
  participant N as NestJS
  participant Q as QueueService
  participant B as pg-boss
  participant P as PrismaService
  W->>N: createApplicationContext(WorkerModule)
  N->>Q: onApplicationBootstrap()
  Q->>B: start()
  Q->>B: createQueue() or updateQueue() for each handler
  Q->>B: work() for each handler
  Q->>B: schedule() and unschedule()
  W->>W: log "Worker is running"
  Note over W,P: SIGTERM
  N->>Q: beforeApplicationShutdown()
  Q->>B: stop(graceful, 20 s)
  B-->>Q: active jobs ended
  N->>P: onApplicationShutdown()
  P->>P: $disconnect()
```

## 3. Rules for the deployment change

The production compose file comes in a later change. It must follow these rules for the service `worker`:

- The back image with the command of JW11. No published port.
- `stop_grace_period: 30s`: more than the 20 s of JW9. The Docker default is 10 s.
- `healthcheck: { disable: true }`: the health check of the image calls `GET /health`, and the worker has no HTTP server. The stale check and `cycle.missed` watch the worker (`docs/scraper-architecture.md` §9).
- `LOG_FORMAT=json` and the log driver `journald` with the tag `houndex-worker` (`docs/scraper-architecture.md` §5.5).
- `env_file: /srv/houndex/secrets/postgres.env` and `extra_hosts: host.docker.internal:host-gateway` (`docs/server-setup.md` §5).
- The network reaches only the site hosts and PostgreSQL (SEC-08.8).

## 4. Sources

- pg-boss queues (policies, retries, expiration, heartbeat): https://pgboss.io/api/queues
- pg-boss workers (`work()`, heartbeat, `job.signal`): https://pgboss.io/api/workers
- pg-boss start and stop: https://pgboss.io/api/ops
- NestJS standalone applications: https://docs.nestjs.com/standalone-applications
