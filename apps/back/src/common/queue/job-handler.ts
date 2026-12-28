import type { Queue } from 'pg-boss';

// The contract of a job of the worker (openspec change 261217-1319, JW5).

/** The pg-boss queue options that a job handler sets. */
export type JobQueueOptions = Pick<
  Queue,
  | 'policy'
  | 'retryLimit'
  | 'retryDelay'
  | 'retryBackoff'
  | 'expireInSeconds'
  | 'heartbeatSeconds'
  | 'deadLetter'
>;

/** One job that `handle()` gets. The signal aborts when the stop of the worker ends (JW9). */
export interface JobContext<T> {
  readonly id: string;
  readonly data: T;
  readonly signal: AbortSignal;
}

/** A queue and its options, for example a queue that the API sends to (openspec change 261217-1325, SR12). */
export interface QueueDefinition {
  /** The queue name: 3 to 50 characters a-z, 0-9 and - (QUEUE_NAME). */
  readonly queue: string;
  readonly queueOptions: JobQueueOptions;
}

/**
 * One queue of the worker and the code of its jobs. Add the handler to the list of
 * worker.module.ts (JW2).
 */
export interface JobHandler<T = unknown> extends QueueDefinition {
  /** A cron expression in Kyiv time, for example `0 10 * * *` (JW7). */
  readonly schedule?: string;
  /**
   * True when the worker must send one job to the queue at its start, for example for missing
   * data (openspec change 261223-1523, CW1).
   */
  needsRunAtStart?(): Promise<boolean>;
  /** A throw logs the error, and the queue retries the job (JW8). */
  handle(job: JobContext<T>): Promise<void>;
}

/** The rule of a queue name (JW5). */
export const QUEUE_NAME = /^[a-z0-9-]{3,50}$/;
