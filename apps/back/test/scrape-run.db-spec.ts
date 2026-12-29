import { randomUUID } from 'node:crypto';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import { PgBoss } from 'pg-boss';
import type { AlertEvent, AlertPort } from '../src/alerts/alert-port.js';
import { DatabaseModule } from '../src/common/database/database.module.js';
import { PrismaService } from '../src/common/database/prisma.service.js';
import { QueueModule } from '../src/common/queue/queue.module.js';
import { QueueSender } from '../src/common/queue/queue-sender.js';
import { ScrapeError } from '../src/scrape/errors/scrape.error.js';
import { RunLogService } from '../src/scrape/run-log.service.js';
import { ScrapeCycleJob } from '../src/scrape/scrape-cycle.job.js';
import { ScrapeDeadJob } from '../src/scrape/scrape-dead.job.js';
import {
  SCRAPE_DEAD_QUEUE,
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

// Database test of changes 261217-1325, 261217-1355 and 261229-1507. Names come from
// openspec/specs/scrape-run/spec.md and openspec/specs/scrape-alerts/spec.md.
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
/** The events of the fake ALERT_PORT of the site jobs. */
let events: AlertEvent[];
const alerts: AlertPort = {
  send: async (event) => {
    events.push(event);
  },
};
/** The worker of the dead-letter test. */
let worker: TestingModule | undefined;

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
  events = [];
  // The pinned dou site queries 1, 2 and 3.
  for (const keyword of ['node.js', 'react', 'qa']) {
    await siteQueries.pin({ site: 'dou', keyword, filters: [] });
  }
});

afterEach(async () => {
  await worker?.close();
  worker = undefined;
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

/** Deletes the jobs of each site queue and of the dead-letter queue that exists. */
async function deleteSiteJobs(): Promise<void> {
  for (const queue of [SCRAPE_DEAD_QUEUE, ...SITE_IDS.map(siteQueueName)]) {
    if (await boss.getQueue(queue)) await boss.deleteAllJobs(queue);
  }
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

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

/** Makes the cycle before C with a `done` cycle run of the site that found `found` (change 261217-1355). */
async function makeEarlierCycle(found: number, site: SiteId = 'dou') {
  const cycle = await prisma.scrapeCycle.create({
    data: {
      slot: new Date('2026-12-16T16:00:00Z'),
      deadlineAt: new Date('2026-12-16T16:50:00Z'),
    },
  });
  return prisma.scrapeRun.create({
    data: {
      site,
      kind: 'cycle',
      cycleId: cycle.id,
      jobId: randomUUID(),
      status: 'done',
      queriesTotal: 3,
      queriesDone: 3,
      found,
    },
  });
}

/** The totals of a `done` site query that found nothing. */
const empty: RunResult = {
  outcome: 'done',
  totals: { pages: 1, requests: 1, found: 0, newCount: 0 },
};

/** Runs the site job of the site of `data` with a fake pg-boss job. */
function runSiteJob(
  runner: SiteQueryRunner,
  data: SiteJobData,
  options: { id?: string; signal?: AbortSignal; alerts?: AlertPort } = {},
): Promise<void> {
  const job = new ScrapeSiteJob(
    data.site,
    runLog,
    siteQueries,
    runner,
    options.alerts ?? alerts,
  );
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

    await job.handle();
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
    await job.handle();

    vi.setSystemTime(new Date('2026-12-17T08:01:05Z'));
    await job.handle();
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
    expect(await newRun()).toMatchObject({
      pages: 7,
      requests: 10,
      found: 40,
      newCount: 5,
    });
    const rows = await prisma.scrapeRunQuery.findMany();
    expect(rows).toHaveLength(3);
    for (const row of rows) {
      expect(row).toMatchObject({ found: 3, newCount: 1 });
    }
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

    const error = await result.catch((reason: unknown) => reason);
    expect(controller.signal.aborted).toBe(true);
    expect(error).toBe(controller.signal.reason);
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

describe('Alerts at the end of a run', () => {
  it('Blocked run sends site.blocked', async () => {
    const cycle = await makeCycle();
    const { runner } = fakeRunner(async (siteQuery) =>
      siteQuery.id === 2
        ? {
            outcome: 'blocked',
            totals: { pages: 0, requests: 1, found: 0, newCount: 0 },
            errorKind: 'block',
          }
        : done,
    );

    await runSiteJob(runner, { kind: 'cycle', site: 'dou', cycleId: cycle.id });

    const run = await newRun();
    expect(events).toEqual([
      {
        type: 'site.blocked',
        level: 'critical',
        site: 'dou',
        cycleId: cycle.id,
        runId: run.id,
        details: { errorKind: 'block' },
      },
    ]);
  });

  it('Layout error sends parser.layout_changed', async () => {
    const cycle = await makeCycle();
    const error = new ScrapeError(
      'layout',
      'No vacancy list on jobs.dou.ua/vacancies/feeds/',
    );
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
    const run = await newRun();
    expect(events).toEqual([
      {
        type: 'parser.layout_changed',
        level: 'critical',
        site: 'dou',
        cycleId: cycle.id,
        runId: run.id,
        details: {
          siteQueryId: 2,
          message: 'No vacancy list on jobs.dou.ua/vacancies/feeds/',
        },
      },
    ]);
  });

  it('Network error sends no alert', async () => {
    const cycle = await makeCycle();
    const error = new ScrapeError('network', 'Connection reset');
    const { runner } = fakeRunner(async () => {
      throw error;
    });

    const result = runSiteJob(runner, {
      kind: 'cycle',
      site: 'dou',
      cycleId: cycle.id,
    });

    await expect(result).rejects.toBe(error);
    expect(events).toEqual([]);
  });

  it('Empty cycle after a good one sends cycle.degraded', async () => {
    const earlier = await makeEarlierCycle(40);
    const cycle = await makeCycle();
    const { runner } = fakeRunner(async () => empty);

    await runSiteJob(runner, { kind: 'cycle', site: 'dou', cycleId: cycle.id });

    const run = await newRun([earlier.id]);
    expect(events).toEqual([
      {
        type: 'cycle.degraded',
        level: 'warning',
        site: 'dou',
        cycleId: cycle.id,
        runId: run.id,
        details: { queriesDone: 3, previousFound: 40 },
      },
    ]);
  });

  it('Empty retry run of a good cycle sends nothing', async () => {
    const earlier = await makeEarlierCycle(40);
    const cycle = await makeCycle();
    const started = new Date();
    const failed = await prisma.scrapeRun.create({
      data: {
        site: 'dou',
        kind: 'cycle',
        cycleId: cycle.id,
        jobId: randomUUID(),
        status: 'failed',
        queriesTotal: 3,
        queriesDone: 2,
        found: 12,
        queries: {
          create: [1, 2].map((siteQueryId) => ({
            siteQueryId,
            status: 'done' as const,
            found: 6,
            startedAt: started,
            finishedAt: started,
          })),
        },
      },
    });
    const { runner, calls } = fakeRunner(async () => empty);

    await runSiteJob(runner, { kind: 'cycle', site: 'dou', cycleId: cycle.id });

    expect(calls).toEqual([3]);
    expect(await newRun([earlier.id, failed.id])).toMatchObject({
      status: 'done',
      found: 0,
    });
    expect(events).toEqual([]);
  });

  it('Failed alert does not fail the job', async () => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    const cycle = await makeCycle();
    const rejecting: AlertPort = {
      send: async () => {
        throw new Error('alert_event is not there');
      },
    };
    const { runner } = fakeRunner(async (siteQuery) =>
      siteQuery.id === 2
        ? {
            outcome: 'blocked',
            totals: { pages: 0, requests: 1, found: 0, newCount: 0 },
            errorKind: 'block',
          }
        : done,
    );

    const result = runSiteJob(
      runner,
      { kind: 'cycle', site: 'dou', cycleId: cycle.id },
      { alerts: rejecting },
    );

    await expect(result).resolves.toBeUndefined();
    expect(await newRun()).toMatchObject({ status: 'blocked' });
  });

  it('First empty cycle sends nothing', async () => {
    const cycle = await makeCycle();
    const { runner } = fakeRunner(async () => empty);

    await runSiteJob(runner, { kind: 'cycle', site: 'dou', cycleId: cycle.id });

    expect(await newRun()).toMatchObject({ status: 'done', found: 0 });
    expect(events).toEqual([]);
  });

  it('Empty feed after a good cycle sends cycle.degraded', async () => {
    await siteQueries.pin({
      site: 'happymonday',
      keyword: 'node.js',
      filters: [],
    });
    const earlier = await makeEarlierCycle(239, 'happymonday');
    const cycle = await makeCycle();
    const { runner } = fakeRunner(
      async () => ({
        outcome: 'done',
        totals: { pages: 0, requests: 0, found: 20, newCount: 0 },
      }),
      async () => empty,
    );

    await runSiteJob(runner, {
      kind: 'cycle',
      site: 'happymonday',
      cycleId: cycle.id,
    });

    const run = await newRun([earlier.id]);
    expect(events).toEqual([
      {
        type: 'cycle.degraded',
        level: 'warning',
        site: 'happymonday',
        cycleId: cycle.id,
        runId: run.id,
        details: { queriesDone: 1, previousFound: 239 },
      },
    ]);
  });
});

describe('No private data in alerts', () => {
  it('Message of a layout error is cut', async () => {
    const cycle = await makeCycle();
    // 300 characters with a line break and a URL with a query string near the start.
    const text = `Layout changed at https://jobs.dou.ua/vacancies/feeds/?search=node.js\nNo items${' x'.repeat(150)}`;
    const error = new ScrapeError('layout', text.slice(0, 300));
    expect(error.message).toHaveLength(300);
    const { runner } = fakeRunner(async () => {
      throw error;
    });

    const result = runSiteJob(runner, {
      kind: 'cycle',
      site: 'dou',
      cycleId: cycle.id,
    });

    await expect(result).rejects.toBe(error);
    expect(events).toHaveLength(1);
    const message = String(events[0].details.message);
    expect(message.length).toBeLessThanOrEqual(200);
    expect(message).not.toMatch(/[\r\n]/);
    expect(message).toContain('https://jobs.dou.ua/vacancies/feeds/');
    for (const value of Object.values(events[0].details)) {
      expect(String(value)).not.toContain('search=');
    }
    const run = await newRun();
    expect(run.errorMessage).not.toContain('search=');
  });
});

describe('Dead site job alert', () => {
  it('Job that ends the retries goes to the dead-letter queue', async () => {
    // The worker logs the error of the job.
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    const cycle = await makeCycle();
    const { runner } = fakeRunner(async () => {
      throw new Error('fails each attempt');
    });
    const siteJob = new ScrapeSiteJob(
      'dou',
      runLog,
      siteQueries,
      runner,
      alerts,
    );
    const deadJob = new ScrapeDeadJob(alerts);
    worker = await Test.createTestingModule({
      imports: [
        DatabaseModule,
        QueueModule.forWorker([
          { provide: siteJob.queue, useFactory: () => siteJob },
          { provide: ScrapeDeadJob, useFactory: () => deadJob },
        ]),
      ],
    }).compile();
    await worker.init();
    const data: SiteJobData = { kind: 'cycle', site: 'dou', cycleId: cycle.id };

    await boss.send(siteQueueName('dou'), data, {
      retryLimit: 0,
      singletonKey: `cycle-${cycle.id}`,
    });

    let dead = await boss.findJobs<SiteJobData>(SCRAPE_DEAD_QUEUE);
    const end = Date.now() + 15_000;
    while ((dead.length === 0 || events.length === 0) && Date.now() < end) {
      await wait(200);
      dead = await boss.findJobs<SiteJobData>(SCRAPE_DEAD_QUEUE);
    }
    expect(dead).toHaveLength(1);
    expect(dead[0].data).toEqual(data);
    expect(events.map((event) => event.type)).toEqual(['job.dead']);
  });
});
