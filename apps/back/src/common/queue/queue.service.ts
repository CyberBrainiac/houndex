import { Inject, Injectable, Optional } from '@nestjs/common';
import type {
  BeforeApplicationShutdown,
  OnApplicationBootstrap,
} from '@nestjs/common';
import type {
  ConstructorOptions,
  Job,
  PgBoss,
  QueueResult,
  SendOptions,
} from 'pg-boss';
import { parseEnv } from '../config/env.js';
import type { ErrorLogger } from '../errors/error-logger.js';
import { logError } from '../errors/error-logger.js';
import { ERROR_LOGGER } from '../errors/error.tokens.js';
import { toAppError } from '../errors/to-app-error.js';
import type {
  JobHandler,
  JobQueueOptions,
  QueueDefinition,
} from './job-handler.js';
import { QUEUE_NAME } from './job-handler.js';

// The job queue of the worker: one pg-boss object (openspec change 261217-1319, JW3–JW9).
// The send-only queue of the API (openspec change 261217-1325, SR12).
// The runs at the worker start (openspec change 261223-1523).

/** Makes the pg-boss object. A unit test gives a fake (JW4). */
export const PG_BOSS_FACTORY = Symbol('PG_BOSS_FACTORY');
export type PgBossFactory = (options: ConstructorOptions) => PgBoss;

/** The job handlers of the worker, from the list of worker.module.ts (JW2). */
export const JOB_HANDLERS = Symbol('JOB_HANDLERS');

/** The role of the queue in its process. No value: the worker. */
export const QUEUE_ROLE = Symbol('QUEUE_ROLE');
/**
 * `worker`: runs the jobs of the handlers. `api`: only sends and reads the jobs of the given
 * queues, and connects at the first use (SR12).
 */
export type QueueRole =
  | { readonly role: 'worker' }
  | { readonly role: 'api'; readonly queues: readonly QueueDefinition[] };
const WORKER_ROLE: QueueRole = { role: 'worker' };

/** The time zone of the schedules (JW7). */
const SCHEDULE_TIME_ZONE = 'Europe/Kyiv';
/** The stop waits at most this time for the active jobs, then aborts their signal (JW9). */
const STOP_TIMEOUT_MS = 20_000;
/** The states of a job that is not finished (openspec change 261223-1300, MC3). */
const OPEN_STATES = ['created', 'retry', 'active'] as const;

@Injectable()
export class QueueService
  implements OnApplicationBootstrap, BeforeApplicationShutdown
{
  private readonly boss: PgBoss;
  /** The start of the API queue at its first use. A failed start is tried again (SR12). */
  private apiStart: Promise<void> | undefined;

  constructor(
    @Inject(PG_BOSS_FACTORY) factory: PgBossFactory,
    @Inject(JOB_HANDLERS) private readonly handlers: readonly JobHandler[],
    @Optional()
    @Inject(ERROR_LOGGER)
    private readonly log: ErrorLogger = logError,
    @Optional()
    @Inject(QUEUE_ROLE)
    private readonly role: QueueRole = WORKER_ROLE,
  ) {
    const env = parseEnv();
    // The schema pgboss: Prisma reads only the schema public (JW3).
    this.boss = factory(
      role.role === 'api'
        ? {
            connectionString: env.DATABASE_URL,
            schema: 'pgboss',
            max: 2,
            application_name: 'houndex-api',
            // The worker owns the maintenance and the schedules (SR12).
            supervise: false,
            schedule: false,
          }
        : {
            connectionString: env.DATABASE_URL,
            schema: 'pgboss',
            max: 3,
            application_name: 'houndex-worker',
          },
    );
    // An `error` event with no listener stops the process (JW8).
    this.boss.on('error', (error) =>
      this.log(toAppError(error, { source: 'job', location: 'pg-boss' })),
    );
  }

  /** Starts pg-boss, makes the queues, starts their workers, sets the schedules and sends the start jobs (JW6, JW7). */
  async onApplicationBootstrap(): Promise<void> {
    if (this.role.role === 'api') {
      // No connection at start: the back app starts with no database (SR12).
      this.checkQueueNames(this.role.queues);
      return;
    }
    this.checkQueueNames(this.handlers);
    await this.boss.start();
    const existing = new Map<string, QueueResult | null>();
    for (const handler of this.handlers) {
      existing.set(handler.queue, await this.boss.getQueue(handler.queue));
    }
    this.checkPolicies(existing);
    for (const handler of this.inCreateOrder(this.handlers)) {
      if (existing.get(handler.queue)) {
        // pg-boss cannot change the policy of a queue.
        const options: JobQueueOptions = { ...handler.queueOptions };
        delete options.policy;
        if (Object.keys(options).length > 0) {
          await this.boss.updateQueue(handler.queue, options);
        }
      } else {
        await this.boss.createQueue(handler.queue, { ...handler.queueOptions });
      }
    }
    for (const handler of this.handlers) {
      await this.boss.work<unknown>(
        handler.queue,
        { localConcurrency: 1, batchSize: 1 },
        (jobs) => this.runJobs(handler, jobs),
      );
    }
    await this.setSchedules();
    await this.sendStartJobs();
  }

  /** Sends a job. The API queue starts pg-boss at its first send (SR12). Null: the policy refused the job. */
  async send(
    queue: string,
    data: object,
    options?: SendOptions,
  ): Promise<string | null> {
    if (this.role.role === 'api') await this.startApi(this.role.queues);
    return options === undefined
      ? this.boss.send(queue, data)
      : this.boss.send(queue, data, options);
  }

  /**
   * True when the queue has a job that is not finished. It reads the jobs: the counts of
   * getQueueStats() can be 60 seconds old (openspec change 261223-1300, MC8).
   */
  async hasOpenJobs(queue: string): Promise<boolean> {
    if (this.role.role === 'api') await this.startApi(this.role.queues);
    for (const state of OPEN_STATES) {
      const jobs = await this.boss.findJobs(queue, {
        where: { state },
        limit: 1,
      });
      if (jobs.length > 0) return true;
    }
    return false;
  }

  /** Takes no new job and waits for the active jobs, before the database pool closes (JW9). */
  async beforeApplicationShutdown(_signal?: string): Promise<void> {
    if (this.role.role === 'api') {
      // An API queue with no use has no connection to close.
      if (!this.apiStart) return;
      try {
        await this.apiStart;
      } catch {
        return;
      }
    }
    await this.boss.stop({
      graceful: true,
      timeout: STOP_TIMEOUT_MS,
      close: true,
    });
  }

  /** Runs the jobs in the handler. An error goes to the log, then to pg-boss for the retry (JW8). */
  private async runJobs(
    handler: JobHandler,
    jobs: Job<unknown>[],
  ): Promise<void> {
    for (const job of jobs) {
      try {
        await handler.handle({
          id: job.id,
          data: job.data,
          signal: job.signal,
        });
      } catch (error) {
        this.log(toAppError(error, { source: 'job', location: handler.queue }));
        throw error;
      }
    }
  }

  /** Starts pg-boss one time and makes the missing queues; never updates an existing queue (SR12). */
  private startApi(queues: readonly QueueDefinition[]): Promise<void> {
    this.apiStart ??= (async () => {
      await this.boss.start();
      for (const definition of this.inCreateOrder(queues)) {
        if (!(await this.boss.getQueue(definition.queue))) {
          await this.boss.createQueue(definition.queue, {
            ...definition.queueOptions,
          });
        }
      }
    })().catch((error: unknown) => {
      this.apiStart = undefined;
      throw error;
    });
    return this.apiStart;
  }

  /** A wrong or duplicate queue name is a bug: it stops the start (JW5, JW6). */
  private checkQueueNames(definitions: readonly QueueDefinition[]): void {
    const seen = new Set<string>();
    for (const { queue } of definitions) {
      if (!QUEUE_NAME.test(queue)) {
        throw new Error(
          `Wrong queue name "${queue}": use 3-50 characters a-z, 0-9 and -`,
        );
      }
      if (seen.has(queue)) {
        throw new Error(`Two job handlers have the queue "${queue}"`);
      }
      seen.add(queue);
    }
  }

  /** A new policy needs a new queue: pg-boss cannot change it (JW6). */
  private checkPolicies(existing: Map<string, QueueResult | null>): void {
    for (const handler of this.handlers) {
      const queue = existing.get(handler.queue);
      const wanted = handler.queueOptions.policy ?? 'standard';
      const current = queue?.policy ?? 'standard';
      if (queue && current !== wanted) {
        throw new Error(
          `Queue "${handler.queue}" has the policy ${current}, its handler has ${wanted}. Delete the queue to change the policy`,
        );
      }
    }
  }

  /** The queues with no dead letter queue first: createQueue() needs the dead letter queue (JW6). */
  private inCreateOrder<T extends QueueDefinition>(
    definitions: readonly T[],
  ): T[] {
    return [
      ...definitions.filter((d) => !d.queueOptions.deadLetter),
      ...definitions.filter((d) => d.queueOptions.deadLetter),
    ];
  }

  /**
   * Sends one job for each handler that needs a run now, when its queue has no open job (CW1,
   * CW2). An error goes to the log and does not stop the start (CW4).
   */
  private async sendStartJobs(): Promise<void> {
    for (const handler of this.handlers) {
      try {
        if (!(await handler.needsRunAtStart?.())) continue;
        if (await this.hasOpenJobs(handler.queue)) continue;
        await this.send(handler.queue, {});
      } catch (error) {
        this.log(toAppError(error, { source: 'job', location: handler.queue }));
      }
    }
  }

  /** Sets the schedules in Kyiv time and removes each schedule that no handler has (JW7). */
  private async setSchedules(): Promise<void> {
    const scheduled = new Set<string>();
    for (const handler of this.handlers) {
      if (handler.schedule === undefined) continue;
      await this.boss.schedule(
        handler.queue,
        handler.schedule,
        {},
        { tz: SCHEDULE_TIME_ZONE },
      );
      scheduled.add(handler.queue);
    }
    for (const { name, key } of await this.boss.getSchedules()) {
      if (scheduled.has(name)) continue;
      if (key) await this.boss.unschedule(name, key);
      else await this.boss.unschedule(name);
    }
  }
}
