import type { INestApplication } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import { wait } from '@repo/shared';
import type { SiteSearchProgress, Vacancy } from '@repo/shared';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { SessionUser } from '../src/common/auth/session-user.js';
import type { SessionVerifier } from '../src/common/auth/session-verifier.js';
import { parseEnv } from '../src/common/config/env.js';
import { PrismaService } from '../src/common/database/prisma.service.js';
import { CurrencyRateJob } from '../src/currency-rate/currency-rate.job.js';
import { SAFE_FETCH } from '../src/scrape/scrape-fetcher.js';
import { WorkerModule } from '../src/worker.module.js';
import { sitePages } from './helpers/site-pages.js';
import type { SitePages } from './helpers/site-pages.js';
import { createTestApp } from './helpers/test-app.js';

// Database test of change 261223-1518. Names come from
// openspec/changes/261223-1518-search-flow-check/specs/search-flow/spec.md.
// The API and the worker run in this process, on the test database and with the real pg-boss.
// Only the sites are fake.

const USER_A: SessionUser = {
  id: '01900000-0000-7000-8000-00000000000a',
  roles: [],
};
const USER_B: SessionUser = {
  id: '01900000-0000-7000-8000-00000000000b',
  roles: [],
};
const HOUR_MS = 3_600_000;
/** The longest time of a search in a test (FL3). */
const SEARCH_MS = 20_000;

const body = {
  keywords: ['node.js'],
  excludeWords: [],
  minSalaryUsd: null,
  siteFilters: [],
};

let prisma: PrismaService;
let app: INestApplication<App>;
let worker: TestingModule;
/** The fake sites. Each test empties the list of the requests. */
let pages: SitePages;
/** The session user of the mock verifier. */
let user: SessionUser;
const verifier: SessionVerifier = { verify: async () => user };

vi.setConfig({ testTimeout: 3 * SEARCH_MS });

beforeAll(async () => {
  vi.stubEnv('SCRAPER_SITES', 'djinni,dou');
  prisma = new PrismaService();
  pages = sitePages();
  // The worker must not ask the bank for the currency rates.
  vi.spyOn(CurrencyRateJob.prototype, 'needsRunAtStart').mockResolvedValue(
    false,
  );
  worker = await Test.createTestingModule({
    imports: [WorkerModule.register(parseEnv())],
  })
    .overrideProvider(SAFE_FETCH)
    .useValue(pages.fetch)
    .compile();
  await worker.init();
  app = await createTestApp({ verifier });
});

beforeEach(async () => {
  await prisma.$executeRaw`DELETE FROM pgboss.job WHERE name LIKE 'scrape-%'`;
  // CASCADE also empties the search requests, the links, the runs and the statuses.
  await prisma.$executeRaw`TRUNCATE app_user, site_query, site_filter_catalog, scrape_cycle, scrape_run, vacancy_posting, vacancy, alert_event RESTART IDENTITY CASCADE`;
  await prisma.user.createMany({
    data: [
      { id: USER_A.id, email: 'a@example.com', name: 'Ada' },
      { id: USER_B.id, email: 'b@example.com', name: 'Bob' },
    ],
  });
  pages.requests.length = 0;
  pages.blockedHosts.clear();
  user = USER_A;
});

// The worker writes the end of a run after the last vacancy: the next test must not empty the
// tables before it.
afterEach(async () => {
  const end = Date.now() + SEARCH_MS;
  while ((await openJobs()) > 0 && Date.now() < end) await wait(100);
  vi.restoreAllMocks();
});

afterAll(async () => {
  await app.close();
  await worker.close();
  await prisma.$disconnect();
  vi.unstubAllEnvs();
});

/** The jobs of the sites that wait or run. */
async function openJobs(): Promise<number> {
  const [row] = await prisma.$queryRaw<{ count: number }[]>`
    SELECT count(*)::int AS count FROM pgboss.job
    WHERE name LIKE 'scrape-site-%' AND state IN ('created', 'retry', 'active')`;
  return row.count;
}

/** Sends the request of the session user and gives `data` of the response. */
async function call<T>(
  method: 'get' | 'post' | 'put',
  path: string,
  data?: object,
): Promise<T> {
  const res = await request(app.getHttpServer())[method](path).send(data);
  expect(res.status).toBeLessThan(300);
  return res.body.data;
}

/** Waits until no site is `searching`, as the front app does, and gives the last progress. */
async function searchEnd(): Promise<SiteSearchProgress[]> {
  const end = Date.now() + SEARCH_MS;
  while (Date.now() < end) {
    const progress = await call<SiteSearchProgress[]>(
      'get',
      '/search-progress',
    );
    if (progress.every(({ state }) => state !== 'searching')) return progress;
    // The limit of the API is 100 requests in 60 seconds.
    await wait(1000);
  }
  throw new Error('The search did not end');
}

/** Saves the search request of the session user, waits for the search and gives its ID. */
async function search(data: object = body): Promise<number> {
  const { id } = await call<{ id: number }>('post', '/search-requests', data);
  await searchEnd();
  return id;
}

async function feed(query = ''): Promise<Vacancy[]> {
  const page = await call<{ items: Vacancy[] }>('get', `/vacancies${query}`);
  return page.items;
}

/** The sites of all sources of the vacancies, each one time. */
function sitesOf(vacancies: Vacancy[]): string[] {
  const sites = vacancies.flatMap(({ sources }) =>
    sources.map(({ site }) => site),
  );
  return [...new Set(sites)].sort((a, b) => a.localeCompare(b));
}

/** The hosts of the requests to the sites, each one time. */
function requestedHosts(): string[] {
  const hosts = pages.requests.map((url) => new URL(url).host);
  return [...new Set(hosts)].sort((a, b) => a.localeCompare(b));
}

describe('Vacancies of a new search request', () => {
  it('New search request gives vacancies', async () => {
    await call('post', '/search-requests', body);

    expect(await searchEnd()).toEqual([
      { site: 'djinni', state: 'done', queriesDone: 1, queriesTotal: 1 },
      { site: 'dou', state: 'done', queriesDone: 1, queriesTotal: 1 },
    ]);
    const vacancies = await feed();
    expect(sitesOf(vacancies)).toEqual(['djinni', 'dou']);
    for (const vacancy of vacancies) {
      expect(vacancy.keywords).toContain('node.js');
      expect(vacancy.title).not.toBe('');
      expect(vacancy.status).toBe('new');
    }
  });

  it('Blocked site does not stop the other site', async () => {
    // The worker logs the block.
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    pages.blockedHosts.add('djinni.co');
    await call('post', '/search-requests', body);

    expect(await searchEnd()).toMatchObject([
      { site: 'djinni', state: 'failed' },
      { site: 'dou', state: 'done' },
    ]);
    expect(sitesOf(await feed())).toEqual(['dou']);
  });

  it('Status stays after a new search', async () => {
    const id = await search();
    const [first] = await feed();
    await call('put', `/vacancies/${first.id}/status`, { status: 'applied' });

    await call('put', `/search-requests/${id}`, {
      ...body,
      keywords: ['node.js', 'react'],
    });
    await searchEnd();

    const applied = await feed('?status=applied');
    expect(applied.map((vacancy) => vacancy.id)).toEqual([first.id]);
  });
});

describe('Fresh data with no new search', () => {
  it('Same search request of another customer', async () => {
    await search();
    const ofUserA = await feed();
    const runs = await prisma.scrapeRun.count();
    pages.requests.length = 0;

    user = USER_B;
    await call('post', '/search-requests', body);

    expect(await openJobs()).toBe(0);
    expect(pages.requests).toEqual([]);
    expect(await prisma.scrapeRun.count()).toBe(runs);
    const ids = (await feed()).map((vacancy) => vacancy.id);
    expect(ids).toEqual(ofUserA.map((vacancy) => vacancy.id));
    expect(ids.length).toBeGreaterThan(0);
  });

  it('Only the new keyword starts a search', async () => {
    const id = await search();
    pages.requests.length = 0;

    await call('put', `/search-requests/${id}`, {
      ...body,
      keywords: ['node.js', 'react'],
    });
    await searchEnd();

    expect(requestedHosts()).toEqual(['djinni.co', 'jobs.dou.ua']);
    for (const url of pages.requests) {
      expect([...new URL(url).searchParams.values()]).toContain('react');
    }
  });

  it('Old data starts a new search', async () => {
    await search();
    await prisma.siteQuery.updateMany({
      data: { lastScrapedAt: new Date(Date.now() - 17 * HOUR_MS) },
    });
    pages.requests.length = 0;

    user = USER_B;
    await search();

    expect(requestedHosts()).toEqual(['djinni.co', 'jobs.dou.ua']);
  });
});
