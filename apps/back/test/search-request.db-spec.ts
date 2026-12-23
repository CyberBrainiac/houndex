import type { INestApplication } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { MockInstance } from 'vitest';
import type { SessionUser } from '../src/common/auth/session-user.js';
import type { SessionVerifier } from '../src/common/auth/session-verifier.js';
import { PrismaService } from '../src/common/database/prisma.service.js';
import { QueueSender } from '../src/common/queue/queue-sender.js';
import type { CatalogFilter } from '../src/site-filter/site-filter.types.js';
import { SiteQueryService } from '../src/site-query/site-query.service.js';
import { crossSite } from './helpers/cross-site.js';
import { expectSafeError } from './helpers/expect-safe.js';
import { createTestApp } from './helpers/test-app.js';

// Database test (http) of change 261223-0914. Names come from
// openspec/changes/261223-0914-search-request-api/specs/search-request/spec.md.
// The app runs on the test database with a mock SessionVerifier and a fake QueueSender.

const USER_A: SessionUser = {
  id: '01900000-0000-7000-8000-00000000000a',
  roles: [],
};
const USER_B: SessionUser = {
  id: '01900000-0000-7000-8000-00000000000b',
  roles: [],
};
const HOUR_MS = 3_600_000;

const djinniExp: CatalogFilter = {
  name: 'exp_level',
  label: 'Experience',
  param: 'exp_level',
  multiple: true,
  options: [
    { value: '1y', label: '1 year', siteValue: '1y', retired: true },
    { value: '2y', label: '2 years', siteValue: '2y' },
    { value: '3y', label: '3 years', siteValue: '3y' },
  ],
};
const douExp: CatalogFilter = {
  name: 'exp',
  label: 'Experience',
  param: 'exp',
  multiple: false,
  options: [
    { value: '1-3', label: '1-3 years', siteValue: '1-3' },
    { value: '3-5', label: '3-5 years', siteValue: '3-5' },
  ],
};

const body = {
  keywords: ['React'],
  excludeWords: ['senior'],
  minSalaryUsd: null,
  siteFilters: [{ site: 'djinni', name: 'exp_level', value: '2y' }],
};

let prisma: PrismaService;
let app: INestApplication<App>;
/** The session user of the mock verifier. */
let user: SessionUser | null;
const verifier: SessionVerifier = { verify: async () => user };
/** The fake QueueSender: the calls are the sent jobs. */
let send: MockInstance<QueueSender['send']>;

beforeAll(async () => {
  vi.stubEnv('SCRAPER_SITES', 'djinni,dou,happymonday');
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
  for (const [site, filter] of [
    ['djinni', djinniExp],
    ['dou', douExp],
  ] as const) {
    await prisma.siteFilterCatalog.create({
      data: { site, version: 1, filters: [{ ...filter }] as object[] },
    });
  }
  vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
  send = vi.spyOn(QueueSender.prototype, 'send').mockResolvedValue('job-1');
  user = USER_A;
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
  vi.unstubAllEnvs();
});

type Body = Record<string, unknown>;

function post(data: Body = body) {
  return request(app.getHttpServer()).post('/search-requests').send(data);
}

function put(id: number, data: Body = body) {
  return request(app.getHttpServer()).put(`/search-requests/${id}`).send(data);
}

function get(path = '/search-requests') {
  return request(app.getHttpServer()).get(path);
}

function remove(id: number) {
  return request(app.getHttpServer()).delete(`/search-requests/${id}`);
}

/** Makes a search request of the session user and gives its ID. R1 is the first one. */
async function make(data: Body = body): Promise<number> {
  const res = await post(data).expect(201);
  send.mockClear();
  return res.body.data.id;
}

/** The links of the search request with their keywords, ordered by ID. */
async function linksOf(searchRequestId: number) {
  const links = await prisma.searchRequestSiteQuery.findMany({
    where: { searchRequestId },
    orderBy: { id: 'asc' },
    include: { siteQuery: { select: { site: true, keyword: true } } },
  });
  return links.map((link) => ({
    id: link.id,
    site: link.siteQuery.site,
    keyword: link.siteQuery.keyword,
    siteParams: link.siteParams,
    active: link.endedAt === null,
  }));
}

/** The number of links for each keyword and state, for example `{ 'react ended': 3 }`. */
async function linkCounts(id: number): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  for (const { keyword, active } of await linksOf(id)) {
    const key = `${keyword} ${active ? 'active' : 'ended'}`;
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

describe('Create a search request', () => {
  it('Customer creates a search request', async () => {
    const res = await post();

    expect(res.status).toBe(201);
    const { data } = res.body;
    expect(data).toEqual({ id: expect.any(Number), ...body });
    const siteQueries = await prisma.siteQuery.findMany();
    expect(siteQueries.map((row) => row.keyword)).toEqual([
      'react',
      'react',
      'react',
    ]);
    const links = await linksOf(data.id);
    expect(links).toHaveLength(3);
    expect(links.every((link) => link.active)).toBe(true);
    for (const { site, siteParams } of links) {
      expect(siteParams).toEqual(
        site === 'djinni' ? [{ param: 'exp_level', value: '2y' }] : [],
      );
    }
  });

  it('New site queries get a job', async () => {
    await post().expect(201);

    const jobs = send.mock.calls.map(([queue, data]) => [queue, data]);
    const rows = await prisma.siteQuery.findMany();
    expect(jobs).toHaveLength(3);
    for (const { id, site } of rows) {
      expect(jobs).toContainEqual([
        `scrape-site-${site}`,
        { kind: 'query', site, siteQueryId: id },
      ]);
    }
  });

  it('Failed send does not fail the request', async () => {
    const errorSpy = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => {});
    send.mockRejectedValue(new Error('no queue'));

    await post().expect(201);

    expect(errorSpy).toHaveBeenCalled();
  });

  it('Two customers share the site queries', async () => {
    await make();
    await prisma.siteQuery.updateMany({
      data: { lastScrapedAt: new Date(Date.now() - HOUR_MS) },
    });
    user = USER_B;

    await post({ ...body, keywords: [' REACT'] }).expect(201);

    expect(await prisma.siteQuery.count()).toBe(3);
    expect(send).not.toHaveBeenCalled();
  });

  it('Third search request is refused', async () => {
    await make();
    await make();

    const res = await post({ ...body, keywords: ['vue'] });

    expectSafeError(res, 400);
    expect(res.body).toMatchObject({
      message: 'You have 2 of 2 search requests. Delete one to create another.',
    });
    expect(res.body.metadata.errorCode).toBe('BAD_REQUEST');
    expect(await prisma.siteQuery.count({ where: { keyword: 'vue' } })).toBe(0);
  });

  it('Session with no customer row creates nothing', async () => {
    await prisma.user.delete({ where: { id: USER_A.id } });

    const res = await post();

    expectSafeError(res, 401);
    expect(await prisma.siteQuery.count()).toBe(0);
  });

  it('Parallel requests do not pass the limit', async () => {
    await make();

    const results = await Promise.all([post(), post(), post()]);

    expect(results.map((res) => res.status).sort((a, b) => a - b)).toEqual([
      201, 400, 400,
    ]);
    expect(await prisma.searchRequest.count()).toBe(2);
  });
});

describe('Checks of a search request', () => {
  it('Entries are cleaned', async () => {
    const res = await post({
      ...body,
      keywords: [' React ', 'react', 'Next.js'],
      excludeWords: ['team  lead'],
    });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      keywords: ['React', 'Next.js'],
      excludeWords: ['team lead'],
    });
  });

  it('Wrong fields are refused (SEC-02.1)', async () => {
    const eleven = Array.from({ length: 11 }, (_, i) => `word ${i}`);
    for (const change of [
      { keywords: [] },
      { keywords: eleven },
      { keywords: ['a'.repeat(61)] },
      { keywords: ['İ'.repeat(60)] },
      { minSalaryUsd: 0 },
    ]) {
      const res = await post({ ...body, ...change });

      expectSafeError(res, 400);
      expect(res.body.metadata.errorCode).toBe('VALIDATION_FAILED');
    }
    expect(await prisma.siteQuery.count()).toBe(0);
  });

  it('User ID in the body is rejected (SEC-01.5)', async () => {
    const res = await post({ ...body, userId: USER_B.id });

    expectSafeError(res, 400);
    expect(await prisma.searchRequest.count()).toBe(0);
  });

  it('Wrong site filters are refused', async () => {
    const djinni = { site: 'djinni', name: 'exp_level' };
    const dou = { site: 'dou', name: 'exp' };
    for (const siteFilters of [
      [{ ...djinni, value: '9y' }],
      [{ ...djinni, value: '1y' }],
      [
        { ...dou, value: '1-3' },
        { ...dou, value: '3-5' },
      ],
      [{ site: 'happymonday', name: 'exp', value: '1-3' }],
    ]) {
      const res = await post({ ...body, siteFilters });

      expectSafeError(res, 400);
      expect(res.body.metadata.errorCode).toBe('VALIDATION_FAILED');
    }
    expect(await prisma.siteQuery.count()).toBe(0);
  });
});

describe('Read the search requests', () => {
  it('Customer reads own search requests', async () => {
    const r1 = await make();
    user = USER_B;
    await make();
    user = USER_A;

    const res = await get();

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([{ id: r1, ...body }]);
    const one = await get(`/search-requests/${r1}`);
    expect(one.body.data).toEqual({ id: r1, ...body });
  });

  it('Anonymous user reads no search request (SEC-01.3)', async () => {
    user = null;

    expectSafeError(await get(), 401);
  });

  it('Other user cannot read a search request (SEC-01.1)', async () => {
    const r1 = await make();
    user = USER_B;

    const res = await get(`/search-requests/${r1}`);

    expectSafeError(res, 404);
    expect(res.body).toMatchObject({
      message: `Search request ${r1} not found`,
    });
  });

  it('Wrong ID is refused (SEC-02.1)', async () => {
    for (const id of ['abc', '0', '2147483648']) {
      const res = await get(`/search-requests/${id}`);

      expectSafeError(res, 400);
      expect(res.body.metadata.errorCode).toBe('VALIDATION_FAILED');
    }
  });
});

describe('Change a search request', () => {
  it('New keyword keeps the history', async () => {
    const r1 = await make();

    await put(r1, { ...body, keywords: ['React', 'Vue'] }).expect(200);
    const res = await put(r1, { ...body, keywords: ['Vue'] });

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      id: r1,
      ...body,
      keywords: ['Vue'],
    });
    expect(await linkCounts(r1)).toEqual({ 'vue active': 3, 'react ended': 3 });
  });

  it('Old keyword comes back', async () => {
    const r1 = await make();
    await put(r1, { ...body, keywords: ['Vue'] }).expect(200);

    await put(r1).expect(200);

    expect(await linkCounts(r1)).toEqual({
      'react active': 3,
      'react ended': 3,
      'vue ended': 3,
    });
  });

  it('Change of the salary keeps the links', async () => {
    const r1 = await make();
    const before = await linksOf(r1);

    const res = await put(r1, { ...body, minSalaryUsd: 1500 });

    expect(res.status).toBe(200);
    expect(res.body.data.minSalaryUsd).toBe(1500);
    expect(await linksOf(r1)).toEqual(before);
    expect(send).not.toHaveBeenCalled();
  });

  it('Other user cannot change a search request (SEC-01.8)', async () => {
    const r1 = await make();
    const before = await prisma.searchRequest.findMany();
    user = USER_B;

    const res = await put(r1, { ...body, keywords: ['Vue'] });

    expectSafeError(res, 404);
    expect(await prisma.searchRequest.findMany()).toEqual(before);
    expect(await linkCounts(r1)).toEqual({ 'react active': 3 });
  });

  it('Cross-site request cannot change a search request (SEC-01.12)', async () => {
    const r1 = await make();

    const res = await crossSite(put(r1, { ...body, keywords: ['Vue'] }));

    expectSafeError(res, 403);
    expect(await linkCounts(r1)).toEqual({ 'react active': 3 });
  });
});

describe('Delete a search request', () => {
  it('Customer deletes a search request', async () => {
    const r1 = await make();

    const res = await remove(r1);

    expect(res.status).toBe(204);
    const list = await get();
    expect(list.body.data).toEqual([]);
    const row = await prisma.searchRequest.findUniqueOrThrow({
      where: { id: r1 },
    });
    expect(row.deletedAt).toBeInstanceOf(Date);
    expect(await linkCounts(r1)).toEqual({ 'react ended': 3 });
    // A deleted search request is missing for each endpoint, and does not count for the limit.
    expectSafeError(await get(`/search-requests/${r1}`), 404);
    expectSafeError(await put(r1), 404);
    expectSafeError(await remove(r1), 404);
    await make();
    await make();
  });

  it('Parallel change and deletion leave no active link', async () => {
    const r1 = await make();

    const [, deletion] = await Promise.all([
      put(r1, { ...body, keywords: ['Vue'] }),
      remove(r1),
    ]);

    expect(deletion.status).toBe(204);
    const row = await prisma.searchRequest.findUniqueOrThrow({
      where: { id: r1 },
    });
    expect(row.deletedAt).toBeInstanceOf(Date);
    const links = await linksOf(r1);
    expect(links.filter((link) => link.active)).toEqual([]);
  });

  it('Site query of nobody stops', async () => {
    const siteQueries = app.get(SiteQueryService);
    const r1 = await make();
    expect(await siteQueries.listActive('dou')).toHaveLength(1);

    await remove(r1).expect(204);

    expect(await siteQueries.listActive('dou')).toEqual([]);
  });

  it('Other user cannot delete a search request (SEC-01.8)', async () => {
    const r1 = await make();
    user = USER_B;

    const res = await remove(r1);

    expectSafeError(res, 404);
    const row = await prisma.searchRequest.findUniqueOrThrow({
      where: { id: r1 },
    });
    expect(row.deletedAt).toBeNull();
    expect(await linkCounts(r1)).toEqual({ 'react active': 3 });
  });

  it('Deletion of the account deletes the history', async () => {
    await make();

    await request(app.getHttpServer()).delete('/me').expect(204);

    expect(await prisma.searchRequest.count()).toBe(0);
    expect(await prisma.searchRequestSiteQuery.count()).toBe(0);
    expect(await prisma.siteQuery.count()).toBe(3);
  });
});
