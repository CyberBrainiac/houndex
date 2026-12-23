import { EventEmitter } from 'node:events';
import type { AppError } from '@repo/shared';
import type { PgBoss } from 'pg-boss';
import type { Mock } from 'vitest';
import { TestJobHandler } from '../../../test/helpers/test-job.handler.js';
import type { ErrorLogger } from '../errors/error-logger.js';
import type { JobHandler, QueueDefinition } from './job-handler.js';
import { QueueService } from './queue.service.js';
import type { PgBossFactory } from './queue.service.js';

// Unit tests of change 261217-1319. Names come from
// openspec/changes/261217-1319-job-worker/specs/job-worker/spec.md.

/** A fake pg-boss that records each call. */
class FakeBoss extends EventEmitter {
  readonly queues = new Map<string, { name: string; policy: string }>();
  readonly schedules: { name: string; key: string }[] = [];
  /** The order of the createQueue() calls. */
  readonly created: string[] = [];
  start = vi.fn(async () => this);
  stop = vi.fn(async () => {});
  getQueue = vi.fn(async (name: string) => this.queues.get(name) ?? null);
  createQueue = vi.fn(async (name: string, _options?: object) => {
    this.created.push(name);
  });
  updateQueue = vi.fn(async (_name: string, _options?: object) => {});
  work = vi.fn(
    async (
      _name: string,
      _options: object,
      _handler: (jobs: object[]) => Promise<unknown>,
    ) => 'worker-1',
  );
  schedule = vi.fn(async () => {});
  unschedule = vi.fn(async () => {});
  getSchedules = vi.fn(async () => this.schedules);
  /** The queue has no job. */
  findJobs = vi.fn(
    async (_name: string, _options?: object): Promise<object[]> => [],
  );
  send = vi.fn(async (_name: string, _data?: object, _options?: object) => {
    this.calls.push('send');
    return 'job-1';
  });
  /** The order of the createQueue() and send() calls of the API queue. */
  readonly calls: string[] = [];
}

let boss: FakeBoss;
let factory: Mock<PgBossFactory>;
let log: Mock<ErrorLogger>;

beforeEach(() => {
  boss = new FakeBoss();
  factory = vi.fn<PgBossFactory>(() => boss as unknown as PgBoss);
  log = vi.fn<ErrorLogger>();
});

/** Makes a QueueService with the fake pg-boss and starts it, as NestJS does. */
async function start(handlers: JobHandler[]): Promise<QueueService> {
  const service = new QueueService(factory, handlers, log);
  await service.onApplicationBootstrap();
  return service;
}

/** A handler with its own queue options and schedule. */
function handler(
  queue: string,
  options: Partial<JobHandler> = {},
): JobHandler<unknown> {
  return {
    queue,
    queueOptions: {},
    handle: async () => {},
    ...options,
  };
}

describe('Queue connection', () => {
  it('Queue gets the connection settings', async () => {
    await start([]);

    expect(factory).toHaveBeenCalledTimes(1);
    expect(factory.mock.calls[0][0]).toMatchObject({
      connectionString: process.env.DATABASE_URL,
      schema: 'pgboss',
      max: 3,
      application_name: 'houndex-worker',
    });
    expect(boss.start).toHaveBeenCalledTimes(1);
  });
});

describe('Queues of the handlers', () => {
  it('New queue gets the handler options', async () => {
    await start([new TestJobHandler()]);

    expect(boss.createQueue).toHaveBeenCalledWith('test-job', {
      retryLimit: 1,
      retryDelay: 0,
    });
    expect(boss.work).toHaveBeenCalledWith(
      'test-job',
      { localConcurrency: 1, batchSize: 1 },
      expect.any(Function),
    );
  });

  it('Existing queue gets new options', async () => {
    boss.queues.set('test-job', { name: 'test-job', policy: 'standard' });

    await start([new TestJobHandler()]);

    expect(boss.updateQueue).toHaveBeenCalledWith('test-job', {
      retryLimit: 1,
      retryDelay: 0,
    });
    expect(boss.createQueue).not.toHaveBeenCalled();
  });

  it('Duplicate queue name stops the start', async () => {
    const result = start([new TestJobHandler(), new TestJobHandler()]);

    await expect(result).rejects.toThrow('test-job');
    expect(boss.work).not.toHaveBeenCalled();
  });

  it('Wrong queue name stops the start', async () => {
    const result = start([new TestJobHandler('Test_Job')]);

    await expect(result).rejects.toThrow('Test_Job');
    expect(boss.createQueue).not.toHaveBeenCalled();
  });

  it('Changed queue policy stops the start', async () => {
    boss.queues.set('test-job', { name: 'test-job', policy: 'standard' });

    const result = start([
      handler('test-job', { queueOptions: { policy: 'stately' } }),
    ]);

    await expect(result).rejects.toThrow('test-job');
    expect(boss.updateQueue).not.toHaveBeenCalled();
    expect(boss.work).not.toHaveBeenCalled();
  });

  it('Dead letter queue is created first', async () => {
    await start([
      handler('test-job', { queueOptions: { deadLetter: 'test-dead' } }),
      handler('test-dead'),
    ]);

    expect(boss.created).toEqual(['test-dead', 'test-job']);
  });
});

describe('Schedules in Kyiv time', () => {
  it('Scheduled handler gets a Kyiv schedule', async () => {
    await start([handler('test-cron', { schedule: '0 10 * * *' })]);

    expect(boss.schedule).toHaveBeenCalledWith(
      'test-cron',
      '0 10 * * *',
      {},
      { tz: 'Europe/Kyiv' },
    );
  });

  it('Schedule with no handler is removed', async () => {
    boss.schedules.push({ name: 'old-job', key: '' });

    await start([new TestJobHandler()]);

    expect(boss.unschedule).toHaveBeenCalledWith('old-job');
  });
});

// Change 261223-1523. Names come from
// openspec/changes/261223-1523-rates-at-worker-start/specs/job-worker/spec.md.
describe('Run at the worker start', () => {
  /** A handler with the queue `test-start` and the start check. */
  function startHandler(needsRunAtStart: () => Promise<boolean>): JobHandler {
    return handler('test-start', { needsRunAtStart });
  }

  it('Handler gets a job at the start', async () => {
    await start([startHandler(async () => true)]);

    expect(boss.send.mock.calls).toEqual([['test-start', {}]]);
    expect(boss.send.mock.invocationCallOrder[0]).toBeGreaterThan(
      boss.work.mock.invocationCallOrder[0],
    );
  });

  it('Handler needs no run', async () => {
    await start([startHandler(async () => false)]);

    expect(boss.send).not.toHaveBeenCalled();
  });

  it('Handler with no start check', async () => {
    await start([new TestJobHandler()]);

    expect(boss.send).not.toHaveBeenCalled();
  });

  it('Open job stops the second job', async () => {
    boss.findJobs.mockImplementation(async (_name, options) =>
      (options as { where: { state: string } }).where.state === 'retry'
        ? [{ id: 'job-1' }]
        : [],
    );

    await start([startHandler(async () => true)]);

    expect(boss.send).not.toHaveBeenCalled();
  });

  it('Failed check does not stop the start', async () => {
    const result = start([
      startHandler(async () => {
        throw new Error('boom');
      }),
    ]);

    await expect(result).resolves.toBeInstanceOf(QueueService);
    expect(boss.send).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledTimes(1);
    expect(log.mock.calls[0][0]).toMatchObject({
      source: 'job',
      location: 'test-start',
    });
  });
});

describe('Job errors', () => {
  it('Job error is logged and thrown again', async () => {
    const testJob = new TestJobHandler();
    const error = new Error('boom');
    testJob.run = async () => {
      throw error;
    };
    await start([testJob]);
    const work = boss.work.mock.calls[0][2];

    const result = work([
      { id: '1', data: {}, signal: new AbortController().signal },
    ]);

    await expect(result).rejects.toBe(error);
    expect(log).toHaveBeenCalledTimes(1);
    expect(log.mock.calls[0][0] as AppError).toMatchObject({
      source: 'job',
      location: 'test-job',
    });
  });

  it('Queue error is logged', async () => {
    await start([new TestJobHandler()]);

    boss.emit('error', new Error('connection lost'));

    expect(log).toHaveBeenCalledTimes(1);
    expect(log.mock.calls[0][0] as AppError).toMatchObject({
      source: 'job',
      location: 'pg-boss',
    });
  });
});

describe('Graceful stop of jobs', () => {
  it('Stop has the graceful settings', async () => {
    const service = await start([new TestJobHandler()]);

    await service.beforeApplicationShutdown('SIGTERM');

    expect(boss.stop).toHaveBeenCalledWith({
      graceful: true,
      timeout: 20000,
      close: true,
    });
  });
});

// Change 261217-1325. Names come from
// openspec/changes/261217-1325-scrape-runs/specs/job-worker/spec.md.
describe('Send-only queue in the API', () => {
  const options = {
    policy: 'stately',
    retryLimit: 2,
    retryDelay: 120,
    expireInSeconds: 7200,
    heartbeatSeconds: 60,
  } as const;
  const queues: QueueDefinition[] = [
    { queue: 'scrape-site-djinni', queueOptions: options },
    { queue: 'scrape-site-dou', queueOptions: options },
  ];

  /** Makes the QueueService of the API and starts it, as NestJS does. */
  async function startApi(): Promise<QueueService> {
    const service = new QueueService(factory, [], log, {
      role: 'api',
      queues,
    });
    await service.onApplicationBootstrap();
    return service;
  }

  it('API queue settings', async () => {
    await startApi();

    expect(factory).toHaveBeenCalledTimes(1);
    expect(factory.mock.calls[0][0]).toMatchObject({
      connectionString: process.env.DATABASE_URL,
      schema: 'pgboss',
      max: 2,
      application_name: 'houndex-api',
      supervise: false,
      schedule: false,
    });
    expect(boss.start).not.toHaveBeenCalled();
    expect(boss.work).not.toHaveBeenCalled();
  });

  it('Missing queue is created in the API', async () => {
    boss.queues.set('scrape-site-dou', {
      name: 'scrape-site-dou',
      policy: 'stately',
    });
    boss.createQueue.mockImplementation(async (name: string) => {
      boss.calls.push(`createQueue ${name}`);
    });
    const service = await startApi();

    await service.send('scrape-site-dou', { n: 1 });

    expect(boss.createQueue).toHaveBeenCalledTimes(1);
    expect(boss.createQueue).toHaveBeenCalledWith(
      'scrape-site-djinni',
      options,
    );
    expect(boss.calls).toEqual(['createQueue scrape-site-djinni', 'send']);
    expect(boss.updateQueue).not.toHaveBeenCalled();
  });

  it('Failed start is tried again', async () => {
    boss.start.mockRejectedValueOnce(new Error('database is down'));
    const service = await startApi();

    const first = service.send('scrape-site-dou', { n: 1 });
    await expect(first).rejects.toThrow('database is down');
    await service.send('scrape-site-dou', { n: 2 });

    expect(boss.start).toHaveBeenCalledTimes(2);
    expect(boss.send).toHaveBeenCalledTimes(1);
  });

  // Change 261223-1300.
  it('First read of the jobs starts the API queue', async () => {
    const service = new QueueService(factory, [], log, {
      role: 'api',
      queues: [{ queue: 'scrape-site-dou', queueOptions: options }],
    });
    await service.onApplicationBootstrap();

    const result = await service.hasOpenJobs('scrape-site-dou');

    expect(result).toBe(false);
    expect(boss.start).toHaveBeenCalledTimes(1);
    expect(boss.createQueue).toHaveBeenCalledWith('scrape-site-dou', options);
  });
});
