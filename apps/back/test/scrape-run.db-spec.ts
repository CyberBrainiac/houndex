import { randomUUID } from 'node:crypto';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import { PgBoss } from 'pg-boss';
import { PrismaService } from '../src/common/database/prisma.service.js';
import { QueueModule } from '../src/common/queue/queue.module.js';
import { QueueSender } from '../src/common/queue/queue-sender.js';
import { RunLogService } from '../src/scrape/run-log.service.js';
import { ScrapeCycleJob } from '../src/scrape/scrape-cycle.job.js';
import {
  siteQueueDefinitions,
  siteQueueName,
} from '../src/scrape/scrape-queues.js';
import type { SiteJobData } from '../src/scrape/scrape-queues.js';
import { ScrapeSiteJob } from '../src/scrape/scrape-site.job.js';
import type {
  RunContext,
  RunResult,
  SiteQueryRunner,
} from '../src/scrape/site-query-runner.js';
import { SiteQueryService } from '../src/site-query/site-query.service.js';
import { SITE_IDS } from '../src/site-query/site-query.types.js';
import type { SiteId, SiteQuery } from '../src/site-query/site-query.types.js';

// Database test of change 261217-1325. Names come from
// openspec/changes/261217-1325-scrape-runs/specs/scrape-run/spec.md.
// The handlers run with a fake pg-boss job { id, data, signal }. The site jobs that the
// cycle job sends go to the queues of the test database through the queue of the API.

const done: RunResult = {
  outcome: 'done',
  totals: { pages: 1, requests: 2, found: 3, newCount: 1 },
};

let prisma: PrismaService;
let siteQueries: SiteQueryService;
let runLog: RunLogService;
let api: TestingModule;
let sender: QueueSender;
/** Reads and deletes the jobs of the site queues. */
let boss: PgBoss;

beforeAll(async () => {
  prisma = new PrismaService();
  siteQueries = new SiteQueryService(prisma);
  runLog = new RunLogService(prisma);
  api = await Test.createTestingModule({
    imports: [QueueModule.forApi(siteQueueDefinitions(SITE_IDS))],
  }).compile();
  await api.init();
  sender = api.get(QueueSender);
  boss = new PgBoss({
    connectionString: process.env.DATABASE_URL,
    schema: 'pgboss',
    max: 1,
    supervise: false,
    schedule: false,
  });
  boss.on('error', (error) => {
    throw error;
  });
  await boss.start();
});

beforeEach(async () => {
  await prisma.$executeRaw`TRUNCATE site_query, scrape_cycle RESTART IDENTITY CASCADE`;
  await deleteSiteJobs();
  // The pinned dou site queries 1, 2 and 3.
  for (const keyword of ['node.js', 'react', 'qa']) {
    await siteQueries.pin({ site: 'dou', keyword, filters: [] });
  }
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

afterAll(async () => {
  await deleteSiteJobs();
  await api.close();
  await boss.stop({ graceful: false, close: true });
  await prisma.$disconnect();
});

/** Deletes the jobs of each site queue that exists. */
async function deleteSiteJobs(): Promise<void> {
  for (const site of SITE_IDS) {
    const queue = siteQueueName(site);
    if (await boss.getQueue(queue)) await boss.deleteAllJobs(queue);
  }
}

/** The jobs of the queue of the site. */
function jobsOf(site: SiteId) {
  return boss.findJobs<SiteJobData>(siteQueueName(site));
}

/** A fake runner. `result` gives the result of each site query; it can throw. */
function fakeRunner(
  result: (siteQuery: SiteQuery, context: RunContext) => Promise<RunResult>,
  prepare?: () => Promise<RunResult>,
) {
  const calls: (number | 'prepare')[] = [];
  const runner: SiteQueryRunner = {
    startRun: (_site, context) => ({
      run: (siteQuery) => {
        calls.push(siteQuery.id);
        return result(siteQuery, context);
      },
      ...(prepare && {
        prepare: () => {
          calls.push('prepare');
          return prepare();
        },
      }),
    }),
  };
  return { runner, calls };
}

/** Makes the cycle C. */
function makeCycle() {
  return prisma.scrapeCycle.create({
    data: {
      slot: new Date('2026-12-17T08:00:00Z'),
      deadlineAt: new Date('2026-12-17T08:50:00Z'),
    },
  });
}

/** Runs the dou site job with a fake pg-boss job. */
function runSiteJob(
  runner: SiteQueryRunner,
  data: SiteJobData,
  options: { id?: string; signal?: AbortSignal } = {},
): Promise<void> {
  const job = new ScrapeSiteJob('dou', runLog, siteQueries, runner);
  return job.handle({
    id: options.id ?? randomUUID(),
    data,
    signal: options.signal ?? new AbortController().signal,
  });
}

/** The one run that a test made, apart from the runs in `except`. */
async function newRun(except: number[] = []) {
  const runs = await prisma.scrapeRun.findMany({
    where: { id: { notIn: except } },
  });
  expect(runs).toHaveLength(1);
  return runs[0];
}

describe('Cycle start', () => {
  it('Cycle sends one job for each enabled site', async () => {
    vi.stubEnv('SCRAPER_SITES', 'djinni,dou');
    const job = new ScrapeCycleJob(prisma, sender);
    // 10:00:05 Kyiv time.
    vi.setSystemTime(new Date('2026-12-17T08:00:05Z'));

    await job.handle({
      id: randomUUID(),
      data: {},
      signal: new AbortController().signal,
    });
    vi.useRealTimers();

    const cycles = await prisma.scrapeCycle.findMany();
    expect(cycles).toHaveLength(1);
    expect(cycles[0].slot).toEqual(new Date('2026-12-17T08:00:00Z'));
    expect(cycles[0].deadlineAt).toEqual(new Date('2026-12-17T08:50:00Z'));
    const cycleId = cycles[0].id;
    for (const site of ['djinni', 'dou'] as const) {
      const jobs = await jobsOf(site);
      expect(jobs).toHaveLength(1);
      expect(jobs[0].data).toEqual({ kind: 'cycle', site, cycleId });
      expect(jobs[0].singletonKey).toBe(`cycle-${cycleId}`);
    }
    expect(await jobsOf('happymonday')).toHaveLength(0);
  });

  it('Retry of the cycle job reuses the cycle', async () => {
    const job = new ScrapeCycleJob(prisma, sender);
    vi.setSystemTime(new Date('2026-12-17T08:00:05Z'));
    await job.handle({
      id: randomUUID(),
      data: {},
      signal: new AbortController().signal,
    });

    vi.setSystemTime(new Date('2026-12-17T08:01:05Z'));
    await job.handle({
      id: randomUUID(),
      data: {},
      signal: new AbortController().signal,
    });
    vi.useRealTimers();

    const cycles = await prisma.scrapeCycle.findMany();
    expect(cycles).toHaveLength(1);
    for (const site of SITE_IDS) {
      const jobs = await jobsOf(site);
      expect(jobs).toHaveLength(1);
      expect(jobs[0].singletonKey).toBe(`cycle-${cycles[0].id}`);
    }
  });
});

describe('Run progress and checkpoint', () => {
  it('Cycle job runs each active site query', async () => {
    const cycle = await makeCycle();
    const { runner, calls } = fakeRunner(async () => done);

    await runSiteJob(runner, { kind: 'cycle', site: 'dou', cycleId: cycle.id });

    expect(calls).toEqual([1, 2, 3]);
    const rows = await prisma.scrapeRunQuery.findMany();
    expect(rows).toHaveLength(3);
    expect(rows.every((row) => row.status === 'done')).toBe(true);
    const run = await newRun();
    expect(run).toMatchObject({
      status: 'done',
      queriesTotal: 3,
      queriesDone: 3,
      pages: 3,
      requests: 6,
      found: 9,
      newCount: 3,
    });
    expect(run.finishedAt).toBeInstanceOf(Date);
    const scraped = await prisma.siteQuery.findMany();
    expect(scraped.every((q) => q.lastScrapedAt instanceof Date)).toBe(true);
  });

  it('Runner prepare runs once for each run', async () => {
    const cycle = await makeCycle();
    const { runner, calls } = fakeRunner(
      async () => done,
      async () => ({
        outcome: 'done',
        totals: { pages: 4, requests: 4, found: 40, newCount: 5 },
      }),
    );

    await runSiteJob(runner, { kind: 'cycle', site: 'dou', cycleId: cycle.id });

    expect(calls).toEqual(['prepare', 1, 2, 3]);
    expect(await newRun()).toMatchObject({ pages: 7, newCount: 8 });
  });

  it('Retry skips the done site queries', async () => {
    const cycle = await makeCycle();
    const started = new Date();
    const r1 = await prisma.scrapeRun.create({
      data: {
        site: 'dou',
        kind: 'cycle',
        cycleId: cycle.id,
        jobId: randomUUID(),
        status: 'running',
        queriesTotal: 3,
        queriesDone: 2,
        queries: {
          create: [1, 2].map((siteQueryId) => ({
            siteQueryId,
            status: 'done' as const,
            startedAt: started,
            finishedAt: started,
          })),
        },
      },
    });
    const { runner, calls } = fakeRunner(async () => done);

    await runSiteJob(runner, { kind: 'cycle', site: 'dou', cycleId: cycle.id });

    const old = await prisma.scrapeRun.findUniqueOrThrow({
      where: { id: r1.id },
    });
    expect(old.status).toBe('interrupted');
    expect(old.finishedAt).toBeInstanceOf(Date);
    expect(calls).toEqual([3]);
    expect(await newRun([r1.id])).toMatchObject({
      queriesTotal: 3,
      queriesDone: 3,
    });
  });
});

describe('Run end states', () => {
  it('Blocked site query ends the run', async () => {
    const cycle = await makeCycle();
    const { runner, calls } = fakeRunner(async (siteQuery) =>
      siteQuery.id === 2
        ? {
            outcome: 'blocked',
            totals: { pages: 0, requests: 1, found: 0, newCount: 0 },
            errorKind: 'block',
          }
        : done,
    );

    const result = runSiteJob(runner, {
      kind: 'cycle',
      site: 'dou',
      cycleId: cycle.id,
    });

    await expect(result).resolves.toBeUndefined();
    expect(await newRun()).toMatchObject({
      status: 'blocked',
      errorKind: 'block',
    });
    expect(calls).toEqual([1, 2]);
  });

  it('Runner error fails the run', async () => {
    const cycle = await makeCycle();
    const error = Object.assign(new Error('reset\nby peer'), {
      kind: 'network',
    });
    const { runner } = fakeRunner(async (siteQuery) => {
      if (siteQuery.id === 2) throw error;
      return done;
    });

    const result = runSiteJob(runner, {
      kind: 'cycle',
      site: 'dou',
      cycleId: cycle.id,
    });

    await expect(result).rejects.toBe(error);
    const failed = await prisma.scrapeRunQuery.findMany({
      where: { status: 'failed' },
    });
    expect(failed.map((row) => row.siteQueryId)).toEqual([2]);
    expect(await newRun()).toMatchObject({
      status: 'failed',
      errorKind: 'network',
      errorMessage: 'reset by peer',
    });
  });

  it('Abort interrupts the run', async () => {
    const cycle = await makeCycle();
    const controller = new AbortController();
    const { runner, calls } = fakeRunner(async () => {
      controller.abort();
      return done;
    });

    const result = runSiteJob(
      runner,
      { kind: 'cycle', site: 'dou', cycleId: cycle.id },
      { signal: controller.signal },
    );

    await expect(result).rejects.toBe(controller.signal.reason);
    expect(await newRun()).toMatchObject({ status: 'interrupted' });
    expect(calls).toEqual([1]);
  });
});

describe('Run heartbeat', () => {
  it('Progress writes the heartbeat', async () => {
    const cycle = await makeCycle();
    let snapshot: Awaited<ReturnType<typeof newRun>> | undefined;
    const { runner } = fakeRunner(async (siteQuery, context) => {
      if (siteQuery.id === 1) {
        // 10:05:00 Kyiv time.
        vi.setSystemTime(new Date('2026-12-17T08:05:00Z'));
        await context.progress({
          pages: 2,
          requests: 3,
          found: 10,
          newCount: 4,
        });
        vi.useRealTimers();
        snapshot = await prisma.scrapeRun.findUniqueOrThrow({
          where: { id: context.run.id },
        });
      }
      return done;
    });

    await runSiteJob(runner, { kind: 'cycle', site: 'dou', cycleId: cycle.id });

    expect(snapshot).toMatchObject({
      pages: 2,
      requests: 3,
      found: 10,
      newCount: 4,
      heartbeatAt: new Date('2026-12-17T08:05:00Z'),
    });
  });
});

describe('New site query job', () => {
  it('Query job runs one site query', async () => {
    const { runner, calls } = fakeRunner(async () => done);

    await runSiteJob(runner, { kind: 'query', site: 'dou', siteQueryId: 1 });

    expect(calls).toEqual([1]);
    expect(await newRun()).toMatchObject({
      kind: 'query',
      cycleId: null,
      queriesTotal: 1,
      queriesDone: 1,
      status: 'done',
    });
  });

  it('Recent site query is skipped', async () => {
    await prisma.siteQuery.update({
      where: { id: 1 },
      data: { lastScrapedAt: new Date(Date.now() - 10 * 60_000) },
    });
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    const { runner, calls } = fakeRunner(async () => done);
    const startRun = vi.spyOn(runner, 'startRun');

    await runSiteJob(runner, { kind: 'query', site: 'dou', siteQueryId: 1 });

    expect(startRun).not.toHaveBeenCalled();
    expect(calls).toEqual([]);
    expect(await prisma.scrapeRun.count()).toBe(0);
    expect(log.mock.calls.map((call) => call[0])).toContain(
      'Site query 1 skipped',
    );
  });

  it('Retry of a query job interrupts its old run', async () => {
    const jobId = randomUUID();
    const r1 = await prisma.scrapeRun.create({
      data: {
        site: 'dou',
        kind: 'query',
        jobId,
        status: 'running',
        queriesTotal: 1,
      },
    });
    const { runner } = fakeRunner(async () => done);

    await runSiteJob(
      runner,
      { kind: 'query', site: 'dou', siteQueryId: 1 },
      { id: jobId },
    );

    const old = await prisma.scrapeRun.findUniqueOrThrow({
      where: { id: r1.id },
    });
    expect(old.status).toBe('interrupted');
    expect(await newRun([r1.id])).toMatchObject({ status: 'done' });
  });
});
