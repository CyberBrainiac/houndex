import type { INestApplication } from '@nestjs/common';
import type { SiteSearchProgress } from '@repo/shared';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { MockInstance } from 'vitest';
import type { SessionUser } from '../src/common/auth/session-user.js';
import type { SessionVerifier } from '../src/common/auth/session-verifier.js';
import { PrismaService } from '../src/common/database/prisma.service.js';
import { QueueSender } from '../src/common/queue/queue-sender.js';
import type { SiteId } from '../src/site-query/site-query.types.js';
import { expectSafeError } from './helpers/expect-safe.js';
import { createTestApp } from './helpers/test-app.js';

// Database test (http) of change 261223-1516. Names come from
// openspec/changes/261223-1516-search-progress/specs/search-progress/spec.md.
// The app runs on the test database with a mock SessionVerifier and a fake QueueSender.

const USER_A: SessionUser = {
  id: '01900000-0000-7000-8000-00000000000a',
  roles: [],
};
const USER_B: SessionUser = {
  id: '01900000-0000-7000-8000-00000000000b',
  roles: [],
};
const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;

let prisma: PrismaService;
let app: INestApplication<App>;
/** The session user of the mock verifier. */
let user: SessionUser | null;
const verifier: SessionVerifier = { verify: async () => user };
/** The queues with an open job, for example `scrape-site-dou`. */
let openQueues: Set<string>;
let hasOpenJobs: MockInstance<QueueSender['hasOpenJobs']>;
/** The ID of R1. */
let r1: number;

beforeAll(async () => {
  vi.stubEnv('SCRAPER_SITES', 'djinni,dou');
  prisma = new PrismaService();
  app = await createTestApp({ verifier });
});

beforeEach(async () => {
  // CASCADE also empties the search requests and their links.
  await prisma.$executeRaw`TRUNCATE app_user, site_query, site_filter_catalog RESTART IDENTITY CASCADE`;
  await prisma.user.createMany({
    data: [
      { id: USER_A.id, email: 'a@example.com', name: 'Ada' },
      { id: USER_B.id, email: 'b@example.com', name: 'Bob' },
    ],
  });
  vi.spyOn(QueueSender.prototype, 'send').mockResolvedValue('job-1');
  openQueues = new Set();
  hasOpenJobs = vi
    .spyOn(QueueSender.prototype, 'hasOpenJobs')
    .mockImplementation(async (queue) => openQueues.has(queue));
  user = USER_A;
  r1 = await save('post', '/search-requests', ['react']);
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
  vi.unstubAllEnvs();
});

/** Saves a search request of the session user with these keywords, and gives its ID. */
async function save(
  method: 'post' | 'put',
  path: string,
  keywords: string[],
): Promise<number> {
  const body = {
    keywords,
    excludeWords: [],
    minSalaryUsd: null,
    siteFilters: [],
  };
  const res = await request(app.getHttpServer())[method](path).send(body);
  expect(res.body.success).toBe(true);
  return res.body.data.id;
}

/** A run scraped the keyword on the site `ago` milliseconds before now. */
async function scraped(
  site: SiteId,
  keyword: string,
  ago: number,
): Promise<void> {
  const { count } = await prisma.siteQuery.updateMany({
    where: { site, keyword },
    data: { lastScrapedAt: new Date(Date.now() - ago) },
  });
  expect(count).toBe(1);
}

/** The items of `GET /search-progress`. */
async function progress(server = app): Promise<SiteSearchProgress[]> {
  const res = await request(server.getHttpServer()).get('/search-progress');
  expect(res.status).toBe(200);
  return res.body.data;
}

/** The item of the site. */
async function progressOf(
  site: SiteId,
): Promise<SiteSearchProgress | undefined> {
  return (await progress()).find((item) => item.site === site);
}

describe('State of the search on each site', () => {
  it('New search runs on 2 sites', async () => {
    openQueues = new Set(['scrape-site-djinni', 'scrape-site-dou']);

    expect(await progress()).toEqual([
      { site: 'djinni', state: 'searching', queriesDone: 0, queriesTotal: 1 },
      { site: 'dou', state: 'searching', queriesDone: 0, queriesTotal: 1 },
    ]);
  });

  it('One of two keywords is done', async () => {
    await save('put', `/search-requests/${r1}`, ['react', 'vue']);
    openQueues.add('scrape-site-dou');
    await scraped('dou', 'react', MINUTE_MS);

    expect(await progressOf('dou')).toEqual({
      site: 'dou',
      state: 'searching',
      queriesDone: 1,
      queriesTotal: 2,
    });
  });

  it('Fresh data is done with no new search', async () => {
    await scraped('djinni', 'react', 15 * HOUR_MS);
    openQueues.add('scrape-site-djinni');

    expect(await progressOf('djinni')).toEqual({
      site: 'djinni',
      state: 'done',
      queriesDone: 1,
      queriesTotal: 1,
    });
  });

  it('Blocked site is failed', async () => {
    expect(await progressOf('djinni')).toMatchObject({
      state: 'failed',
      queriesDone: 0,
    });
  });

  it('Old data is not done', async () => {
    await scraped('dou', 'react', 17 * HOUR_MS);

    expect(await progressOf('dou')).toMatchObject({ state: 'failed' });
  });

  it('Search that ends during the request is done', async () => {
    hasOpenJobs.mockImplementation(async (queue) => {
      if (queue === 'scrape-site-dou') await scraped('dou', 'react', 0);
      return false;
    });

    expect(await progressOf('dou')).toMatchObject({ state: 'done' });
  });
});

describe('Site queries of the progress', () => {
  it('Two search requests share a site query', async () => {
    await save('post', '/search-requests', ['react', 'vue']);

    expect(await progressOf('djinni')).toMatchObject({ queriesTotal: 2 });
  });

  it('Removed keyword does not count', async () => {
    await save('put', `/search-requests/${r1}`, ['vue']);

    expect(await progressOf('djinni')).toMatchObject({ queriesTotal: 1 });
  });

  it('Disabled site is not in the progress', async () => {
    vi.stubEnv('SCRAPER_SITES', 'dou');
    const douApp = await createTestApp({ verifier });
    try {
      const items = await progress(douApp);

      expect(items.map(({ site }) => site)).toEqual(['dou']);
    } finally {
      await douApp.close();
      vi.stubEnv('SCRAPER_SITES', 'djinni,dou');
    }
  });

  it('Deleted search request gives no progress', async () => {
    await request(app.getHttpServer())
      .delete(`/search-requests/${r1}`)
      .expect(204);

    expect(await progress()).toEqual([]);
  });
});

describe('Access to the progress', () => {
  it('Other user sees no progress of User A (SEC-01.1)', async () => {
    user = USER_B;

    expect(await progress()).toEqual([]);
  });

  it('Anonymous user has no progress (SEC-01.3)', async () => {
    user = null;
    const res = await request(app.getHttpServer()).get('/search-progress');

    expectSafeError(res, 401);
  });
});
