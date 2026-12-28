import { Logger } from '@nestjs/common';
import type { INestApplicationContext } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PgBoss } from 'pg-boss';
import { DatabaseModule } from '../src/common/database/database.module.js';
import type { JobContext } from '../src/common/queue/job-handler.js';
import { QueueModule } from '../src/common/queue/queue.module.js';
import { QueueSender } from '../src/common/queue/queue-sender.js';
import { TestJobHandler } from './helpers/test-job.handler.js';
import type { TestJobData } from './helpers/test-job.handler.js';

// Database test of change 261217-1319. Names come from
// openspec/changes/261217-1319-job-worker/specs/job-worker/spec.md.
// The worker runs on the test database. A second pg-boss object sends the jobs.

const RUN = Date.now().toString(36);
let count = 0;
/** A new queue name for each test, so no job of an earlier run gets in. */
const newQueue = () => `test-job-${RUN}-${++count}`;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

let sender: PgBoss;
let worker: INestApplicationContext | undefined;
const queues: string[] = [];

beforeAll(async () => {
  sender = new PgBoss({
    connectionString: process.env.DATABASE_URL,
    schema: 'pgboss',
    max: 1,
    supervise: false,
    schedule: false,
  });
  sender.on('error', (error) => {
    throw error;
  });
  await sender.start();
});

afterEach(async () => {
  await worker?.close();
  worker = undefined;
  vi.restoreAllMocks();
});

afterAll(async () => {
  for (const queue of queues) await sender.deleteQueue(queue);
  await sender.stop({ graceful: false, close: true });
});

/** Starts the worker with one handler, as WorkerModule does. */
async function startWorker(
  handler: TestJobHandler,
): Promise<INestApplicationContext> {
  queues.push(handler.queue);
  const moduleRef = await Test.createTestingModule({
    imports: [
      DatabaseModule,
      QueueModule.forWorker([
        { provide: TestJobHandler, useFactory: () => handler },
      ]),
    ],
  }).compile();
  await moduleRef.init();
  return moduleRef;
}

/** Reads the state of the job until it is `state`, at most 15 seconds. */
async function waitForState(
  queue: string,
  id: string,
  state: string,
): Promise<string | undefined> {
  const end = Date.now() + 15_000;
  let current: string | undefined;
  while (Date.now() < end) {
    [{ state: current } = { state: undefined }] = await sender.findJobs(queue, {
      id,
    });
    if (current === state) return current;
    await wait(200);
  }
  return current;
}

describe('Queues of the handlers', () => {
  it('Job runs in its handler', async () => {
    const handler = new TestJobHandler(newQueue());
    const received: JobContext<TestJobData>[] = [];
    handler.run = async (job) => {
      received.push(job);
    };
    worker = await startWorker(handler);

    const id = (await sender.send(handler.queue, { n: 1 })) as string;

    expect(await waitForState(handler.queue, id, 'completed')).toBe(
      'completed',
    );
    expect(received).toHaveLength(1);
    expect(received[0].data).toEqual({ n: 1 });
    expect(received[0].signal).toBeInstanceOf(AbortSignal);
  });
});

describe('Job errors', () => {
  it('Failed job runs again', async () => {
    // The worker logs the error of the first call.
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    const handler = new TestJobHandler(newQueue());
    let calls = 0;
    handler.run = async () => {
      calls += 1;
      if (calls === 1) throw new Error('first call fails');
    };
    worker = await startWorker(handler);

    const id = (await sender.send(handler.queue, { n: 2 })) as string;

    expect(await waitForState(handler.queue, id, 'completed')).toBe(
      'completed',
    );
    expect(calls).toBe(2);
  });
});

describe('Graceful stop of jobs', () => {
  it('Stop waits for the active job', async () => {
    const handler = new TestJobHandler(newQueue());
    let started: () => void = () => {};
    const active = new Promise<void>((resolve) => (started = resolve));
    let endedAt = 0;
    handler.run = async () => {
      started();
      await wait(300);
      endedAt = Date.now();
    };
    worker = await startWorker(handler);
    const id = (await sender.send(handler.queue, { n: 3 })) as string;
    await active;

    await worker.close();
    const closedAt = Date.now();
    worker = undefined;

    expect(endedAt).toBeGreaterThan(0);
    expect(closedAt).toBeGreaterThanOrEqual(endedAt);
    expect(await waitForState(handler.queue, id, 'completed')).toBe(
      'completed',
    );
  });
});

// Change 261223-1300: the queue of the API reads the jobs, and no worker runs.
describe('Open jobs of a queue', () => {
  let queue: string;

  beforeEach(async () => {
    queue = newQueue();
    queues.push(queue);
    const queueOptions = { retryLimit: 1, retryDelay: 60 };
    worker = await Test.createTestingModule({
      imports: [QueueModule.forApi([{ queue, queueOptions }])],
    }).compile();
    await sender.createQueue(queue, queueOptions);
  });

  const hasOpenJobs = () =>
    (worker as INestApplicationContext).get(QueueSender).hasOpenJobs(queue);

  it('Open job is found', async () => {
    const id = (await sender.send(queue, { n: 1 })) as string;
    expect(await waitForState(queue, id, 'created')).toBe('created');
    expect(await hasOpenJobs()).toBe(true);

    await sender.fetch(queue);
    expect(await waitForState(queue, id, 'active')).toBe('active');
    expect(await hasOpenJobs()).toBe(true);

    await sender.fail(queue, id);
    expect(await waitForState(queue, id, 'retry')).toBe('retry');
    expect(await hasOpenJobs()).toBe(true);
  });

  it('Ended job is not open', async () => {
    const completed = (await sender.send(queue, { n: 1 })) as string;
    await sender.fetch(queue);
    await sender.complete(queue, completed);
    const failed = (await sender.send(
      queue,
      { n: 2 },
      { retryLimit: 0 },
    )) as string;
    await sender.fetch(queue);
    await sender.fail(queue, failed);
    expect(await waitForState(queue, completed, 'completed')).toBe('completed');
    expect(await waitForState(queue, failed, 'failed')).toBe('failed');

    expect(await hasOpenJobs()).toBe(false);
  });
});
