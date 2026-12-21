import { randomUUID } from 'node:crypto';
import { Logger } from '@nestjs/common';
import type { TestingModule } from '@nestjs/testing';
import { PrismaService } from '../src/common/database/prisma.service.js';
import { DailyMaintenanceJob } from '../src/scrape/daily-maintenance.job.js';
import { buildWorkerHandlers } from './helpers/worker-handlers.js';

// Database test of change 261217-1358. Names come from
// openspec/changes/261217-1358-freshness-maintenance/specs/scrape-maintenance/spec.md.
// The job runs with a fake pg-boss job { id, data, signal }. A spy on $executeRaw counts the
// delete statements.

/** 03:00 in Kyiv. */
const NOW = new Date('2026-12-17T01:00:00Z');

let prisma: PrismaService;
let logSpy: ReturnType<typeof vi.spyOn>;
let moduleRef: TestingModule | undefined;

beforeAll(() => {
  prisma = new PrismaService();
});

beforeEach(async () => {
  await prisma.$executeRaw`TRUNCATE scrape_cycle, scrape_run, scrape_snapshot RESTART IDENTITY CASCADE`;
  logSpy = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
});

afterEach(async () => {
  await moduleRef?.close();
  moduleRef = undefined;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

afterAll(async () => {
  await prisma.$disconnect();
});

/** `count` snapshots of no run, made at `createdAt`. */
async function makeSnapshots(count: number, createdAt: Date): Promise<void> {
  await prisma.scrapeSnapshot.createMany({
    data: Array.from({ length: count }, () => ({
      site: 'dou' as const,
      url: 'https://jobs.dou.ua/vacancies/feeds/',
      status: 403,
      headers: {},
      body: new Uint8Array([1]),
      errorKind: 'block',
      createdAt,
    })),
  });
}

/** Runs the job at `now` with a fake pg-boss job. */
async function runJob(signal = new AbortController().signal): Promise<void> {
  vi.setSystemTime(NOW);
  try {
    await new DailyMaintenanceJob(prisma).handle({
      id: randomUUID(),
      data: undefined,
      signal,
    });
  } finally {
    vi.useRealTimers();
  }
}

/** The text of the arguments of the log calls. */
function logText(): string[] {
  return logSpy.mock.calls.map((call: unknown[]) => JSON.stringify(call));
}

describe('Daily maintenance schedule', () => {
  it('Maintenance job has its schedule', async () => {
    const built = await buildWorkerHandlers();
    moduleRef = built.moduleRef;

    const maintenance = built.handlers.find(
      (h) => h.queue === 'scrape-maintenance',
    );

    expect(maintenance).toBeDefined();
    expect(maintenance?.schedule).toBe('0 3 * * *');
    expect(maintenance?.queueOptions).toEqual({
      retryLimit: 1,
      retryDelay: 600,
    });
  });
});

describe('Old snapshots are deleted', () => {
  it('Old snapshot is deleted and a new one stays', async () => {
    await makeSnapshots(1, new Date('2026-11-10T00:00:00Z'));
    await makeSnapshots(1, new Date('2026-12-10T00:00:00Z'));

    await runJob();

    const left = await prisma.scrapeSnapshot.findMany();
    expect(left.map((row) => row.createdAt)).toEqual([
      new Date('2026-12-10T00:00:00Z'),
    ]);
    expect(logText()).toContainEqual(
      JSON.stringify(['Old snapshots deleted: 1']),
    );
  });

  it('Many old snapshots are deleted in parts', async () => {
    await makeSnapshots(1200, new Date('2026-11-01T00:00:00Z'));
    const statements = vi.spyOn(prisma, '$executeRaw');

    await runJob();

    expect(await prisma.scrapeSnapshot.count()).toBe(0);
    // 500, 500, then 200: fewer than 500 ends the job.
    expect(statements).toHaveBeenCalledTimes(3);
  });

  it('Abort stops the deletion', async () => {
    await makeSnapshots(1200, new Date('2026-11-01T00:00:00Z'));
    const controller = new AbortController();
    const reason = new Error('Worker stops');
    const original = prisma.$executeRaw.bind(prisma);
    vi.spyOn(prisma, '$executeRaw').mockImplementation(((
      ...args: Parameters<typeof original>
    ) =>
      original(...args).then((count) => {
        controller.abort(reason);
        return count;
      })) as typeof original);

    await expect(runJob(controller.signal)).rejects.toBe(reason);

    expect(await prisma.scrapeSnapshot.count()).toBe(700);
  });
});
