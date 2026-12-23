import { ConsoleLogger, Logger } from '@nestjs/common';
import type { INestApplicationContext } from '@nestjs/common';
import { EnvError } from './common/config/env.js';
import { CurrencyRateJob } from './currency-rate/currency-rate.job.js';
import { bootstrapWorker } from './worker-bootstrap.js';

// Unit tests of change 261217-1319. Names come from
// openspec/changes/261217-1319-job-worker/specs/job-worker/spec.md.

// A fake pg-boss: the worker starts with no database. It has no queue, so the worker
// creates the queues of its handlers (openspec change 261217-1325).
const fakeBoss = vi.hoisted(() => ({
  on: vi.fn(),
  start: vi.fn(async () => undefined),
  stop: vi.fn(async () => undefined),
  getQueue: vi.fn(async () => null),
  createQueue: vi.fn(async () => undefined),
  work: vi.fn(async () => 'worker-1'),
  schedule: vi.fn(async () => undefined),
  getSchedules: vi.fn(async () => []),
}));

vi.mock('pg-boss', () => ({
  PgBoss: vi.fn(function () {
    return fakeBoss;
  }),
}));

let app: INestApplicationContext | undefined;
let logSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  // The start check of the adapters needs an adapter for each enabled site: the default
  // (no variable) enables all sites, and each site has one (openspec change 261217-1331, EN3;
  // 261217-1338; 261217-1343; 261217-1344).
  vi.stubEnv('SCRAPER_SITES', undefined);
  // This unit test has no database for the start check of the rates (openspec change 261223-1523).
  vi.spyOn(CurrencyRateJob.prototype, 'needsRunAtStart').mockResolvedValue(
    false,
  );
  logSpy = vi.spyOn(Logger, 'log').mockImplementation(() => {});
  vi.spyOn(ConsoleLogger.prototype, 'log').mockImplementation(() => {});
});

afterEach(async () => {
  await app?.close();
  app = undefined;
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  fakeBoss.start.mockClear();
});

describe('Worker start', () => {
  it('Worker starts with no HTTP server', async () => {
    app = await bootstrapWorker();

    expect(
      (app as unknown as { getHttpServer?: unknown }).getHttpServer,
    ).toBeUndefined();
    expect(logSpy).toHaveBeenCalledWith('Worker is running', 'Bootstrap');
  });

  it('Wrong env stops the worker (SEC-07.3)', async () => {
    vi.stubEnv('DATABASE_URL', undefined);

    await expect(bootstrapWorker()).rejects.toBeInstanceOf(EnvError);
    expect(fakeBoss.start).not.toHaveBeenCalled();
  });
});

describe('Worker shutdown signals', () => {
  it('Worker listens to SIGTERM and SIGINT', async () => {
    const term = process.listenerCount('SIGTERM');
    const int = process.listenerCount('SIGINT');

    app = await bootstrapWorker();

    expect(process.listenerCount('SIGTERM')).toBe(term + 1);
    expect(process.listenerCount('SIGINT')).toBe(int + 1);
  });
});
