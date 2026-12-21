import { EventEmitter } from 'node:events';
import type { AppError } from '@repo/shared';
import type { PgBoss } from 'pg-boss';
import { TestJobHandler } from '../../../test/helpers/test-job.handler.js';
import type { JobHandler } from './job-handler.js';
import { QueueService } from './queue.service.js';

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
}

let boss: FakeBoss;
let factory: ReturnType<typeof vi.fn>;
let log: ReturnType<typeof vi.fn>;

beforeEach(() => {
  boss = new FakeBoss();
  factory = vi.fn(() => boss as unknown as PgBoss);
  log = vi.fn();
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
