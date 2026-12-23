import type { INestApplication } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import { PgBoss } from 'pg-boss';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { SessionUser } from '../src/common/auth/session-user.js';
import type { SessionVerifier } from '../src/common/auth/session-verifier.js';
import { PrismaService } from '../src/common/database/prisma.service.js';
import { QueueSender } from '../src/common/queue/queue-sender.js';
import { ScrapeCycleJob } from '../src/scrape/scrape-cycle.job.js';
import {
  SCRAPE_DEAD_QUEUE,
  siteQueueDefinitions,
  siteQueueName,
} from '../src/scrape/scrape-queues.js';
import type { SiteJobData } from '../src/scrape/scrape-queues.js';
import { SITE_IDS } from '../src/site-query/site-query.types.js';
import type { SiteId } from '../src/site-query/site-query.types.js';
import { crossSite } from './helpers/cross-site.js';
import { expectSafeError } from './helpers/expect-safe.js';
import { createTestApp } from './helpers/test-app.js';

// Database test (http) of change 261223-1300. Names come from
// openspec/specs/scrape-run/spec.md.
// The app runs on the test database with a mock SessionVerifier. No worker runs: a second
// pg-boss object reads the jobs and changes their states.

const USER_A: SessionUser = { id: 'user-a', roles: [] };
const ADMIN: SessionUser = { id: 'admin-1', roles: ['admin'] };
const NOW = new Date('2026-12-23T12:20:30Z');

let prisma: PrismaService;
let boss: PgBoss;
let app: INestApplication<App> | undefined;
/** The session user of the mock verifier. */
let user: SessionUser | null;
const verifier: SessionVerifier = { verify: async () => user };

beforeAll(async () => {
  prisma = new PrismaService();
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
  for (const { queue, queueOptions } of siteQueueDefinitions(SITE_IDS)) {
    if (!(await boss.getQueue(queue))) {
      await boss.createQueue(queue, { ...queueOptions });
    }
  }
});

beforeEach(async () => {
  await prisma.$executeRaw`TRUNCATE scrape_cycle RESTART IDENTITY CASCADE`;
  await deleteJobs();
  vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
  vi.stubEnv('SCRAPER_SITES', 'djinni,dou');
  user = ADMIN;
});

afterEach(async () => {
  vi.useRealTimers();
  await app?.close();
  app = undefined;
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

afterAll(async () => {
  await deleteJobs();
  await boss.stop({ graceful: false, close: true });
  await prisma.$disconnect();
});

async function deleteJobs(): Promise<void> {
  for (const queue of [SCRAPE_DEAD_QUEUE, ...SITE_IDS.map(siteQueueName)]) {
    await boss.deleteAllJobs(queue);
  }
}

/** Sends POST /admin/scrape-cycles at the time `at`. */
async function startCycle(at: Date = NOW) {
  app ??= await createTestApp({ verifier });
  vi.setSystemTime(at);
  const res = await request(app.getHttpServer()).post('/admin/scrape-cycles');
  vi.useRealTimers();
  return res;
}

function jobsOf(site: SiteId) {
  return boss.findJobs<SiteJobData>(siteQueueName(site));
}

/** A job of the queue of the site with the state `created`. */
async function makeJob(
  site: SiteId,
  data: SiteJobData = { kind: 'cycle', site, cycleId: 900 },
  retryLimit = 2,
): Promise<string> {
  const id = await boss.send(siteQueueName(site), data, {
    singletonKey: 'test',
    retryLimit,
  });
  return id as string;
}

/** Changes the created jobs of the site to `active`. */
async function activate(site: SiteId): Promise<void> {
  expect(await boss.fetch(siteQueueName(site))).toHaveLength(1);
}

async function stateOf(site: SiteId, id: string): Promise<string | undefined> {
  return (await jobsOf(site)).find((job) => job.id === id)?.state;
}

describe('Manual cycle access', () => {
  it('Anonymous user cannot start a cycle (SEC-01.3)', async () => {
    user = null;

    const res = await startCycle();

    expectSafeError(res, 401);
    expect(res.body.metadata.errorCode).toBe('UNAUTHORIZED');
    expect(await prisma.scrapeCycle.count()).toBe(0);
  });

  it('Regular user cannot start a cycle (SEC-01.4)', async () => {
    user = USER_A;

    const res = await startCycle();

    expectSafeError(res, 403);
    expect(await prisma.scrapeCycle.count()).toBe(0);
  });

  it('Cross-site request cannot start a cycle (SEC-01.12)', async () => {
    app = await createTestApp({ verifier });

    const res = await crossSite(
      request(app.getHttpServer()).post('/admin/scrape-cycles'),
    );

    expectSafeError(res, 403);
    expect(await prisma.scrapeCycle.count()).toBe(0);
  });
});

describe('Manual cycle', () => {
  it('Admin starts a cycle', async () => {
    const res = await startCycle();

    expect(res.status).toBe(202);
    const cycles = await prisma.scrapeCycle.findMany();
    expect(cycles).toHaveLength(1);
    expect(cycles[0]).toMatchObject({
      slot: new Date('2026-12-23T12:20:00Z'),
      startedAt: NOW,
      deadlineAt: new Date('2026-12-23T13:10:00Z'),
    });
    const cycleId = cycles[0].id;
    expect(res.body.data).toEqual({ cycleId, sites: ['djinni', 'dou'] });
    for (const site of ['djinni', 'dou'] as const) {
      const jobs = await jobsOf(site);
      expect(jobs).toHaveLength(1);
      expect(jobs[0].data).toEqual({ kind: 'cycle', site, cycleId });
      expect(jobs[0].singletonKey).toBe(`cycle-${cycleId}`);
    }
    expect(await jobsOf('happymonday')).toHaveLength(0);
  });

  it('Second cycle in the same hour is a new cycle', async () => {
    await prisma.scrapeCycle.create({
      data: {
        slot: new Date('2026-12-23T12:00:00Z'),
        deadlineAt: new Date('2026-12-23T12:50:00Z'),
      },
    });
    for (const site of ['djinni', 'dou'] as const) {
      const id = await makeJob(site);
      await activate(site);
      await boss.complete(siteQueueName(site), id);
      expect(await stateOf(site, id)).toBe('completed');
    }

    const res = await startCycle();

    expect(res.status).toBe(202);
    expect(await prisma.scrapeCycle.count()).toBe(2);
  });

  it('Scheduled cycle starts during a manual cycle', async () => {
    // 09:59:30 Kyiv time.
    const res = await startCycle(new Date('2026-12-23T07:59:30Z'));
    const manualId = (res.body as { data: { cycleId: number } }).data.cycleId;
    await activate('dou');
    const job = new ScrapeCycleJob(
      prisma,
      (app as INestApplication<App>).get(QueueSender, { strict: false }),
    );

    vi.setSystemTime(new Date('2026-12-23T08:00:05Z'));
    await job.handle();
    vi.useRealTimers();

    const cycles = await prisma.scrapeCycle.findMany({
      orderBy: { id: 'asc' },
    });
    expect(cycles).toHaveLength(2);
    expect(cycles[1].slot).toEqual(new Date('2026-12-23T08:00:00Z'));
    const jobs = await jobsOf('dou');
    expect(
      jobs
        .map((item) => item.singletonKey)
        .toSorted((a, b) => String(a).localeCompare(String(b))),
    ).toEqual(
      [`cycle-${manualId}`, `cycle-${cycles[1].id}`].toSorted((a, b) =>
        String(a).localeCompare(String(b)),
      ),
    );
  });

  it('No enabled site gives an empty list', async () => {
    vi.stubEnv('SCRAPER_SITES', '');

    const res = await startCycle();

    expect(res.status).toBe(202);
    expect(res.body.data.sites).toEqual([]);
  });
});

describe('One scrape at a time', () => {
  it('Waiting or running job refuses the start', async () => {
    const queue = siteQueueName('dou');
    const id = await makeJob('dou');
    const steps = [
      { state: 'created', enter: async () => {} },
      { state: 'active', enter: () => activate('dou') },
      { state: 'retry', enter: () => boss.fail(queue, id) },
    ];

    for (const { state, enter } of steps) {
      await enter();
      expect(await stateOf('dou', id)).toBe(state);

      const res = await startCycle();

      expectSafeError(res, 409);
      expect(res.body.metadata.errorCode, state).toBe('SCRAPE_IN_PROGRESS');
    }
    expect(await prisma.scrapeCycle.count()).toBe(0);
    expect(await jobsOf('djinni')).toHaveLength(0);
  });

  it('Query job refuses the start', async () => {
    await makeJob('dou', { kind: 'query', site: 'dou', siteQueryId: 1 });

    const res = await startCycle();

    expectSafeError(res, 409);
    expect(res.body.metadata.errorCode).toBe('SCRAPE_IN_PROGRESS');
  });

  it('Ended jobs do not refuse the start', async () => {
    const completed = await makeJob('djinni');
    await activate('djinni');
    await boss.complete(siteQueueName('djinni'), completed);
    const failed = await makeJob('dou', undefined, 0);
    await activate('dou');
    await boss.fail(siteQueueName('dou'), failed);
    expect(await stateOf('djinni', completed)).toBe('completed');
    expect(await stateOf('dou', failed)).toBe('failed');

    const res = await startCycle();

    expect(res.status).toBe(202);
  });

  it('Job of a disabled site does not refuse the start', async () => {
    await makeJob('happymonday');

    const res = await startCycle();

    expect(res.status).toBe(202);
  });

  it('Parallel requests start one cycle', async () => {
    app = await createTestApp({ verifier });
    const server = app.getHttpServer();
    vi.setSystemTime(NOW);

    const responses = await Promise.all(
      [1, 2, 3].map(() => request(server).post('/admin/scrape-cycles')),
    );
    vi.useRealTimers();

    expect(
      responses.map((res) => res.status).toSorted((a, b) => a - b),
    ).toEqual([202, 409, 409]);
    expect(await prisma.scrapeCycle.count()).toBe(1);
    expect(await jobsOf('djinni')).toHaveLength(1);
    expect(await jobsOf('dou')).toHaveLength(1);
  });
});
