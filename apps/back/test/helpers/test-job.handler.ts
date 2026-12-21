import type {
  JobContext,
  JobHandler,
  JobQueueOptions,
} from '../../src/common/queue/job-handler.js';

// A job handler for the tests of the worker (openspec change 261217-1319).

export type TestJobData = Record<string, unknown>;

/** The queue `test-job` (or the queue a test sets), with a handle() that a test sets. */
export class TestJobHandler implements JobHandler<TestJobData> {
  readonly queueOptions: JobQueueOptions = { retryLimit: 1, retryDelay: 0 };

  /** What handle() does. A test sets it. */
  run: (job: JobContext<TestJobData>) => Promise<void> = async () => {};

  constructor(readonly queue = 'test-job') {}

  handle(job: JobContext<TestJobData>): Promise<void> {
    return this.run(job);
  }
}
