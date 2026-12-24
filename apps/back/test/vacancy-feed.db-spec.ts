import type { INestApplication } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import type { Vacancy } from '@repo/shared';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { SessionUser } from '../src/common/auth/session-user.js';
import type { SessionVerifier } from '../src/common/auth/session-verifier.js';
import { PrismaService } from '../src/common/database/prisma.service.js';
import { QueueSender } from '../src/common/queue/queue-sender.js';
import { SiteQueryService } from '../src/site-query/site-query.service.js';
import type { SiteId } from '../src/site-query/site-query.types.js';
import { addPosting } from './helpers/add-posting.js';
import { expectSafeError } from './helpers/expect-safe.js';
import { createTestApp } from './helpers/test-app.js';

// Database test (http) of changes 261223-0917 and 261224-1240. Names come from
// openspec/specs/vacancy-feed/spec.md.
// The app runs on the test database with a mock SessionVerifier and a fake QueueSender.

const USER_A: SessionUser = {
  id: '01900000-0000-7000-8000-00000000000a',
  roles: [],
};
const USER_B: SessionUser = {
  id: '01900000-0000-7000-8000-00000000000b',
  roles: [],
};
const NOW = new Date('2026-12-23T10:00:00Z');
const HOUR_MS = 3_600_000;
const R1 = {
  keywords: ['react', 'next.js'],
  excludeWords: ['senior'],
  minSalaryUsd: null,
  siteFilters: [],
};

let prisma: PrismaService;
let app: INestApplication<App>;
/** The session user of the mock verifier. */
let user: SessionUser | null;
const verifier: SessionVerifier = { verify: async () => user };
let r1: number;
/** The IDs of the vacancies V1–V7. */
let v: Record<string, number>;

/** The time some hours before `now`. */
function hoursAgo(hours: number): Date {
  return new Date(NOW.getTime() - hours * HOUR_MS);
}

function usd(min: number | null, max: number | null) {
  return {
    salaryMin: min,
    salaryMax: max,
    salaryCurrency: 'USD',
    salaryPeriod: 'month',
  };
}

/** The site query of the site and the keyword found the posting at `createdAt`. */
async function addMatch(
  site: SiteId,
  keyword: string,
  postingId: number,
  createdAt = hoursAgo(1),
): Promise<void> {
  const { siteQuery } = await app
    .get(SiteQueryService)
    .findOrCreate({ site, keyword, filters: [] });
  await prisma.postingMatch.create({
    data: { siteQueryId: siteQuery.id, postingId, createdAt },
  });
}

/** Adds a posting `hours` hours before `now` and its match, and gives the vacancy ID. */
async function add(
  site: SiteId,
  keyword: string,
  hours: number,
  fields: Parameters<typeof addPosting>[1],
): Promise<number> {
  const posting = await addPosting(prisma, {
    site,
    publishedAt: hoursAgo(hours),
    ...fields,
  });
  await addMatch(site, keyword, posting.id);
  return posting.vacancyId;
}

function get(path: string) {
  return request(app.getHttpServer()).get(path);
}

/** Saves a search request of the session user and gives its ID. */
async function addSearch(body: object): Promise<number> {
  const res = await request(app.getHttpServer())
    .post('/search-requests')
    .send(body)
    .expect(201);
  return res.body.data.id;
}

async function changeR1(change: object): Promise<void> {
  await request(app.getHttpServer())
    .put(`/search-requests/${r1}`)
    .send({ ...R1, ...change })
    .expect(200);
}

/** The names of the vacancies of a list, for example `['V1', 'V3']`, and its `total`. */
async function listOf(path: string): Promise<[string[], number]> {
  const res = await get(path).expect(200);
  const { items, total } = res.body.data as { items: Vacancy[]; total: number };
  const names = items.map(
    ({ id }) => Object.keys(v).find((name) => v[name] === id) ?? `ID ${id}`,
  );
  return [names, total];
}

beforeAll(async () => {
  prisma = new PrismaService();
  app = await createTestApp({ verifier });
  await prisma.currencyRate.deleteMany();
  await prisma.currencyRate.createMany({
    data: [
      { currency: 'USD', usdRate: 1, rateDate: NOW },
      { currency: 'EUR', usdRate: 1.1, rateDate: NOW },
    ],
  });
});

beforeEach(async () => {
  // Only the clock is fake: the timers of the database and of supertest run.
  vi.setSystemTime(NOW);
  // CASCADE also empties the search requests, the links, the matches and the statuses.
  await prisma.$executeRaw`TRUNCATE app_user, site_query, vacancy_posting, vacancy RESTART IDENTITY CASCADE`;
  await prisma.user.createMany({
    data: [
      { id: USER_A.id, email: 'a@example.com', name: 'Ada' },
      { id: USER_B.id, email: 'b@example.com', name: 'Bob' },
    ],
  });
  vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
  vi.spyOn(QueueSender.prototype, 'send').mockResolvedValue('job-1');
  user = USER_A;
  r1 = await addSearch(R1);
  const react = { title: 'React developer', companyName: 'Acme' };
  const v1 = await add('djinni', 'react', 1, {
    ...react,
    hrEmail: 'hr@acme.example',
  });
  // The posting with the salary is older, and it is the main posting of V1.
  await add('dou', 'react', 2, {
    ...react,
    ...usd(2000, 3000),
    description: 'Text of DOU',
    vacancyId: v1,
  });
  v = {
    V1: v1,
    V2: await add('dou', 'react', 3, {
      title: 'Senior React developer',
      companyName: 'Globex',
      ...usd(5000, 6000),
    }),
    V3: await add('djinni', 'next.js', 4, { title: 'Next.js developer' }),
    V4: await add('happymonday', 'react', 5, {
      title: 'Frontend developer',
      companyName: 'Initech',
      ...usd(1500, null),
      salaryCurrency: 'EUR',
    }),
    V5: await add('dou', 'react', 6, {
      title: 'React intern',
      companyName: 'Umbrella',
      ...usd(500, 700),
      status: 'closed',
    }),
    V6: await add('djinni', 'vue', 7, {
      title: 'Vue developer',
      companyName: 'Hooli',
      ...usd(null, 2500),
    }),
    V7: await add('dou', 'react', 8, {
      title: 'React Native developer',
      companyName: 'Acme',
      ...usd(3000, null),
    }),
  };
  await prisma.userVacancy.createMany({
    data: (
      [
        ['V3', 'viewed'],
        ['V4', 'applied'],
        ['V5', 'applied'],
        ['V7', 'not_interested'],
      ] as const
    ).map(([name, status]) => ({
      userId: USER_A.id,
      vacancyId: v[name] as number,
      status,
    })),
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

afterAll(async () => {
  // The state after the migration.
  await prisma.currencyRate.deleteMany({ where: { currency: 'EUR' } });
  await app.close();
  await prisma.$disconnect();
});

describe('Feed of a customer', () => {
  it('Feed with no filter', async () => {
    const res = await get('/vacancies');

    expect(res.status).toBe(200);
    const { items, total } = res.body.data;
    expect(total).toBe(3);
    expect(items.map((item: Vacancy) => item.id)).toEqual([v.V1, v.V3, v.V4]);
    // The salary and the date of the main posting: the feed query has the same order.
    expect(items[0]).toEqual({
      id: v.V1,
      title: 'React developer',
      companyName: 'Acme',
      salary: { min: 2000, max: 3000, currency: 'USD', period: 'month' },
      cities: [],
      remote: null,
      keywords: ['react'],
      sources: [
        { site: 'dou', url: expect.any(String) },
        { site: 'djinni', url: expect.any(String) },
      ],
      publishedAt: hoursAgo(2).toISOString(),
      lastCheckedAt: NOW.toISOString(),
      closed: false,
      status: 'new',
    });
  });

  it('Old vacancy is not in the feed', async () => {
    await prisma.vacancyPosting.updateMany({
      where: { vacancyId: v.V3 },
      data: { publishedAt: hoursAgo(15 * 24) },
    });

    expect(await listOf('/vacancies')).toEqual([['V1', 'V4'], 2]);
  });

  it('Ended link gives no vacancy', async () => {
    await changeR1({ keywords: ['next.js'] });

    expect(await listOf('/vacancies')).toEqual([['V3'], 1]);
  });

  it('Other user does not see the feed (SEC-01.1)', async () => {
    user = USER_B;

    expect(await listOf('/vacancies')).toEqual([[], 0]);
  });

  it('Anonymous user has no feed (SEC-01.3)', async () => {
    user = null;

    expectSafeError(await get('/vacancies'), 401);
  });

  it('List has no private fields (SEC-02.4)', async () => {
    const res = await get('/vacancies').expect(200);

    expect(res.body.data.items).toHaveLength(3);
    for (const item of res.body.data.items) {
      for (const key of [
        'description',
        'hrEmail',
        'raw',
        'contentHash',
        'dedupKey',
      ]) {
        expect(item).not.toHaveProperty(key);
      }
    }
  });
});

describe('Minimum salary of a search request', () => {
  it('Vacancy with no salary passes the minimum', async () => {
    await changeR1({ minSalaryUsd: 2000 });

    expect(await listOf('/vacancies')).toEqual([['V1', 'V3'], 2]);
  });

  it('Posting with no salary does not show a vacancy that pays less', async () => {
    await changeR1({ minSalaryUsd: 4000 });

    expect(await listOf('/vacancies')).toEqual([['V3'], 1]);
  });

  it('Salary of a closed posting does not count', async () => {
    await changeR1({ minSalaryUsd: 4000 });
    await prisma.vacancyPosting.updateMany({
      where: { vacancyId: v.V1, site: 'dou' },
      data: { status: 'closed' },
    });

    expect(await listOf('/vacancies')).toEqual([['V1', 'V3'], 2]);
  });

  it('Salary with no currency rate passes the minimum', async () => {
    await changeR1({ minSalaryUsd: 2000 });
    const eur = await prisma.currencyRate.delete({
      where: { currency: 'EUR' },
    });
    try {
      expect(await listOf('/vacancies')).toEqual([['V1', 'V3', 'V4'], 3]);
    } finally {
      await prisma.currencyRate.create({ data: eur });
    }
  });
});

describe('Filters of the feed', () => {
  it('Filter by the minimum salary', async () => {
    expect(await listOf('/vacancies?minSalary=1600')).toEqual([
      ['V1', 'V4'],
      2,
    ]);
    // The filters apply together.
    expect(await listOf('/vacancies?minSalary=1600&status=applied')).toEqual([
      ['V4'],
      1,
    ]);
  });

  it('Filter by the keyword', async () => {
    expect(await listOf('/vacancies?keyword=Next.js')).toEqual([['V3'], 1]);
  });

  it('Filter by the status', async () => {
    expect(await listOf('/vacancies?status=applied')).toEqual([['V4'], 1]);
    expect(await listOf('/vacancies?status=not_interested')).toEqual([
      ['V7'],
      1,
    ]);
    expect(await listOf('/vacancies?status=new')).toEqual([['V1'], 1]);
  });

  it('Filter by the search request', async () => {
    const r2 = await addSearch({ ...R1, keywords: ['vue'] });

    expect(await listOf(`/vacancies?searchRequestId=${r2}`)).toEqual([
      ['V6'],
      1,
    ]);
  });

  it('Search request of another user finds nothing (SEC-01.1)', async () => {
    user = USER_B;

    expect(await listOf(`/vacancies?searchRequestId=${r1}`)).toEqual([[], 0]);
  });

  it('Wrong filter is refused (SEC-03.3)', async () => {
    for (const query of [
      'status=root',
      'minSalary=-5',
      'take=101',
      'status[not]=new',
      'keyword=%20',
    ]) {
      expectSafeError(await get(`/vacancies?${query}`), 400);
    }
  });
});

describe('Pages of the lists', () => {
  it('Second page', async () => {
    expect(await listOf('/vacancies?take=2&skip=2')).toEqual([['V4'], 3]);
  });

  it('Page after the last page', async () => {
    expect(await listOf('/vacancies?skip=20')).toEqual([[], 3]);
  });

  it('Pages of the applications', async () => {
    expect(await listOf('/applications?take=1&skip=1')).toEqual([['V5'], 2]);
  });
});

describe('Data of one vacancy', () => {
  /** One item of `foundBy` of R1. */
  function foundBy(site: string, keyword: string, active: boolean) {
    return {
      searchRequestId: r1,
      site,
      keyword,
      filters: [],
      foundAt: hoursAgo(1).toISOString(),
      active,
    };
  }

  it('Customer reads a vacancy', async () => {
    const res = await get(`/vacancies/${v.V1}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      id: v.V1,
      status: 'new',
      description: 'Text of DOU',
      hrEmail: 'hr@acme.example',
      keywords: ['react'],
    });
    expect(res.body.data).not.toHaveProperty('raw');
    expect(res.body.data.foundBy).toHaveLength(2);
    expect(res.body.data.foundBy).toEqual(
      expect.arrayContaining([
        foundBy('djinni', 'react', true),
        foundBy('dou', 'react', true),
      ]),
    );
    expect(await prisma.userVacancy.count({ where: { vacancyId: v.V1 } })).toBe(
      0,
    );
  });

  it('Old search stays in foundBy', async () => {
    await changeR1({ keywords: ['next.js'] });

    const res = await get(`/vacancies/${v.V1}`).expect(200);

    expect(res.body.data.foundBy).toHaveLength(2);
    expect(res.body.data.foundBy).toEqual(
      expect.arrayContaining([
        foundBy('djinni', 'react', false),
        foundBy('dou', 'react', false),
      ]),
    );
  });

  it('Search that ended before the match is not in foundBy', async () => {
    await changeR1({ keywords: ['next.js'] });
    const { id } = await prisma.vacancyPosting.findFirstOrThrow({
      where: { vacancyId: v.V3 },
    });
    await addMatch('djinni', 'react', id, hoursAgo(-1));

    const res = await get(`/vacancies/${v.V3}`).expect(200);

    expect(res.body.data.foundBy).toEqual([foundBy('djinni', 'next.js', true)]);
    expect(res.body.data.keywords).toEqual(['next.js']);
  });

  it('Closed vacancy has data', async () => {
    const res = await get(`/vacancies/${v.V5}`).expect(200);

    expect(res.body.data).toMatchObject({
      title: 'React intern',
      closed: true,
      status: 'applied',
    });
  });

  it('Other user cannot read a vacancy (SEC-01.1)', async () => {
    user = USER_B;

    const res = await get(`/vacancies/${v.V1}`);

    expectSafeError(res, 404);
    expect(res.body).toMatchObject({ message: `Vacancy ${v.V1} not found` });
  });

  it('Wrong ID is refused (SEC-02.1)', async () => {
    expectSafeError(await get('/vacancies/abc'), 400);
  });
});

describe('Applications of a customer', () => {
  it('Closed vacancy stays in the applications', async () => {
    expect(await listOf('/applications')).toEqual([['V4', 'V5'], 2]);
  });

  it('Deleted search request keeps the applications', async () => {
    await request(app.getHttpServer())
      .delete(`/search-requests/${r1}`)
      .expect(204);

    expect(await listOf('/applications')).toEqual([['V4', 'V5'], 2]);
  });

  it('Other user sees no applications (SEC-01.1)', async () => {
    user = USER_B;

    expect(await listOf('/applications')).toEqual([[], 0]);
  });

  it('Anonymous user has no applications (SEC-01.3)', async () => {
    user = null;

    expectSafeError(await get('/applications'), 401);
  });
});
