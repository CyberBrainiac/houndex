import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import type { ScrapeStatus } from '@repo/shared';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { SessionUser } from '../src/common/auth/session-user.js';
import type { SessionVerifier } from '../src/common/auth/session-verifier.js';
import { PrismaService } from '../src/common/database/prisma.service.js';
import type { Prisma } from '../src/generated/prisma/client.js';
import { SiteQueryService } from '../src/site-query/site-query.service.js';
import { expectSafeError } from './helpers/expect-safe.js';
import { createTestApp } from './helpers/test-app.js';

// Database test (http) of change 261217-1357. Names come from
// openspec/changes/261217-1357-scrape-status/specs/scrape-status/spec.md.
// The app runs on the test database with a mock SessionVerifier.

const USER_A: SessionUser = { id: 'user-a', roles: [] };
const ADMIN: SessionUser = { id: 'admin-1', roles: ['admin'] };
const NOW = new Date('2026-12-17T08:30:00Z');
const AFTER_DEADLINE = new Date('2026-12-17T08:55:00Z');

let prisma: PrismaService;
let app: INestApplication<App>;
/** The session user of the mock verifier. */
let user: SessionUser | null;
const verifier: SessionVerifier = { verify: async () => user };

beforeAll(() => {
  prisma = new PrismaService();
});

beforeEach(async () => {
  await prisma.$executeRaw`TRUNCATE site_query, scrape_cycle, scrape_run RESTART IDENTITY CASCADE`;
  vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
  vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
  vi.stubEnv('SCRAPER_SITES', 'djinni,dou');
  user = ADMIN;
  app = await createTestApp({ verifier });
  // The cycle 12.
  await prisma.scrapeCycle.create({
    data: {
      id: 12,
      slot: new Date('2026-12-17T08:00:00Z'),
      startedAt: new Date('2026-12-17T08:00:00Z'),
      deadlineAt: new Date('2026-12-17T08:50:00Z'),
    },
  });
});

afterEach(async () => {
  await app.close();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

afterAll(async () => {
  await prisma.$disconnect();
});

/** A run of the cycle 12, started at 08:00:05. */
function makeRun(data: Partial<Prisma.ScrapeRunUncheckedCreateInput>) {
  return prisma.scrapeRun.create({
    data: {
      site: 'djinni',
      kind: 'cycle',
      cycleId: 12,
      jobId: randomUUID(),
      startedAt: new Date('2026-12-17T08:00:05Z'),
      heartbeatAt: new Date('2026-12-17T08:29:00Z'),
      ...data,
    },
  });
}

/** An ended run of the cycle 12. */
function makeEndedRun(
  site: 'djinni' | 'dou',
  status: 'done' | 'failed' | 'blocked',
  data: Partial<Prisma.ScrapeRunUncheckedCreateInput> = {},
) {
  return makeRun({
    site,
    status,
    finishedAt: new Date('2026-12-17T08:20:00Z'),
    heartbeatAt: new Date('2026-12-17T08:20:00Z'),
    ...data,
  });
}

/** GET /admin/scrape-status at the time `at`. */
function getStatus(at: Date = NOW) {
  vi.setSystemTime(at);
  return request(app.getHttpServer()).get('/admin/scrape-status');
}

/** The data of a 200 response. */
async function statusAt(at: Date = NOW): Promise<ScrapeStatus> {
  const res = await getStatus(at);
  expect(res.status).toBe(200);
  return (res.body as { data: ScrapeStatus }).data;
}

describe('Scrape status access', () => {
  it('Anonymous user gets no status (SEC-01.3)', async () => {
    user = null;

    const res = await getStatus();

    expectSafeError(res, 401);
    expect(res.body.metadata.errorCode).toBe('UNAUTHORIZED');
  });

  it('Regular user gets no status (SEC-01.4)', async () => {
    user = USER_A;

    const res = await getStatus();

    expectSafeError(res, 403);
  });
});

describe('Status of each site', () => {
  it('Running site and idle site', async () => {
    const nodeJs = await new SiteQueryService(prisma).pin({
      site: 'djinni',
      keyword: 'node.js',
      filters: [],
    });
    await makeRun({
      id: 40,
      queriesDone: 7,
      queriesTotal: 12,
      currentQueryId: nodeJs.id,
      pages: 15,
      requests: 20,
      found: 180,
      newCount: 9,
    });

    const res = await getStatus();

    expect(res.status).toBe(200);
    const data = (res.body as { data: ScrapeStatus }).data;
    expect(data.sites).toEqual([
      {
        site: 'djinni',
        state: 'running',
        runId: 40,
        kind: 'cycle',
        queriesDone: 7,
        queriesTotal: 12,
        currentQuery: 'node.js',
        pages: 15,
        found: 180,
        newCount: 9,
        startedAt: '2026-12-17T08:00:05.000Z',
        heartbeatAt: '2026-12-17T08:29:00.000Z',
        finishedAt: null,
        // From 08:00:05 to 08:30:00.
        durationSeconds: 1795,
        errorKind: null,
      },
      {
        site: 'dou',
        state: 'idle',
        runId: null,
        kind: null,
        queriesDone: null,
        queriesTotal: null,
        currentQuery: null,
        pages: null,
        found: null,
        newCount: null,
        startedAt: null,
        heartbeatAt: null,
        finishedAt: null,
        durationSeconds: null,
        errorKind: null,
      },
    ]);
    expect(data.cycle).toEqual({
      id: 12,
      startedAt: '2026-12-17T08:00:00.000Z',
      deadlineAt: '2026-12-17T08:50:00.000Z',
      state: 'running',
    });
  });

  it('Run with an old heartbeat is stale', async () => {
    await makeRun({ id: 40, heartbeatAt: new Date('2026-12-17T08:26:00Z') });

    const data = await statusAt();

    expect(data.sites[0]).toMatchObject({
      site: 'djinni',
      state: 'stale',
      runId: 40,
    });
  });

  it('Cycle after its deadline is late', async () => {
    await makeEndedRun('djinni', 'done');
    await makeEndedRun('dou', 'failed', { errorKind: 'network' });

    const data = await statusAt(AFTER_DEADLINE);

    expect(data.cycle?.state).toBe('late');
    // An ended run gives its duration from the start to the end.
    expect(data.sites[0]).toMatchObject({
      state: 'done',
      finishedAt: '2026-12-17T08:20:00.000Z',
      durationSeconds: 1195,
    });
    expect(data.sites[1]).toMatchObject({ state: 'failed' });
  });

  it('Cycle with each site done or blocked is done', async () => {
    await makeEndedRun('djinni', 'done');
    await makeEndedRun('dou', 'blocked', { errorKind: 'block' });

    const data = await statusAt(AFTER_DEADLINE);

    expect(data.cycle?.state).toBe('done');
  });
});

describe('No error details in the status', () => {
  it('Failed run shows only the kind (SEC-05.5)', async () => {
    const run = await makeEndedRun('dou', 'failed', {
      errorKind: 'network',
      errorMessage: 'reset by peer',
    });

    const res = await getStatus();

    expect(res.status).toBe(200);
    const data = (res.body as { data: ScrapeStatus }).data;
    expect(data.sites[1]).toMatchObject({
      site: 'dou',
      state: 'failed',
      errorKind: 'network',
    });
    expect(res.text).not.toContain('reset by peer');
    expect(res.text).not.toContain('jobId');
    expect(res.text).not.toContain(run.jobId);
  });
});
