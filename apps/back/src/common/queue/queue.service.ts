import { Inject, Injectable, Optional } from '@nestjs/common';
import type {
  BeforeApplicationShutdown,
  OnApplicationBootstrap,
} from '@nestjs/common';
import type { ConstructorOptions, Job, PgBoss, QueueResult } from 'pg-boss';
import { parseEnv } from '../config/env.js';
import type { ErrorLogger } from '../errors/error-logger.js';
import { logError } from '../errors/error-logger.js';
import { ERROR_LOGGER } from '../errors/error.tokens.js';
import { toAppError } from '../errors/to-app-error.js';
import type { JobHandler, JobQueueOptions } from './job-handler.js';
import { QUEUE_NAME } from './job-handler.js';

// The job queue of the worker: one pg-boss object (openspec change 261217-1319, JW3–JW9).

/** Makes the pg-boss object. A unit test gives a fake (JW4). */
export const PG_BOSS_FACTORY = Symbol('PG_BOSS_FACTORY');
export type PgBossFactory = (options: ConstructorOptions) => PgBoss;

/** The job handlers of the worker, from the list of worker.module.ts (JW2). */
export const JOB_HANDLERS = Symbol('JOB_HANDLERS');

/** The time zone of the schedules (JW7). */
const SCHEDULE_TIME_ZONE = 'Europe/Kyiv';
/** The stop waits at most this time for the active jobs, then aborts their signal (JW9). */
const STOP_TIMEOUT_MS = 20_000;

@Injectable()
export class QueueService
  implements OnApplicationBootstrap, BeforeApplicationShutdown
{
  private readonly boss: PgBoss;

  constructor(
    @Inject(PG_BOSS_FACTORY) factory: PgBossFactory,
    @Inject(JOB_HANDLERS) private readonly handlers: readonly JobHandler[],
    @Optional()
    @Inject(ERROR_LOGGER)
    private readonly log: ErrorLogger = logError,
  ) {
    const env = parseEnv();
    // The schema pgboss: Prisma reads only the schema public (JW3).
    this.boss = factory({
      connectionString: env.DATABASE_URL,
      schema: 'pgboss',
      max: 3,
      application_name: 'houndex-worker',
    });
    // An `error` event with no listener stops the process (JW8).
    this.boss.on('error', (error) =>
      this.log(toAppError(error, { source: 'job', location: 'pg-boss' })),
    );
  }

  /** Starts pg-boss, makes the queues, starts their workers and sets the schedules (JW6, JW7). */
  async onApplicationBootstrap(): Promise<void> {
    this.checkQueueNames();
    await this.boss.start();
    const existing = new Map<string, QueueResult | null>();
    for (const handler of this.handlers) {
      existing.set(handler.queue, await this.boss.getQueue(handler.queue));
    }
    this.checkPolicies(existing);
    for (const handler of this.inCreateOrder()) {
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
  }

  /** Takes no new job and waits for the active jobs, before the database pool closes (JW9). */
  async beforeApplicationShutdown(_signal?: string): Promise<void> {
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

  /** A wrong or duplicate queue name is a bug: it stops the start (JW5, JW6). */
  private checkQueueNames(): void {
    const seen = new Set<string>();
    for (const { queue } of this.handlers) {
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
  private inCreateOrder(): JobHandler[] {
    return [
      ...this.handlers.filter((h) => !h.queueOptions.deadLetter),
      ...this.handlers.filter((h) => h.queueOptions.deadLetter),
    ];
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
