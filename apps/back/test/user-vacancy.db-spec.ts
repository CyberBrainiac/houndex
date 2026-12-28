import type { INestApplication } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { SessionUser } from '../src/common/auth/session-user.js';
import type { SessionVerifier } from '../src/common/auth/session-verifier.js';
import { PrismaService } from '../src/common/database/prisma.service.js';
import { QueueSender } from '../src/common/queue/queue-sender.js';
import { addPosting } from './helpers/add-posting.js';
import { crossSite } from './helpers/cross-site.js';
import { expectSafeError } from './helpers/expect-safe.js';
import { createTestApp } from './helpers/test-app.js';

// Database test (http) of change 261223-0916. Names come from
// openspec/changes/261223-0916-vacancy-status-api/specs/user-vacancy/spec.md.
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

let prisma: PrismaService;
let app: INestApplication<App>;
/** The session user of the mock verifier. */
let user: SessionUser | null;
const verifier: SessionVerifier = { verify: async () => user };
/** The search request of User A with the keyword `react`. */
let searchRequestId: number;
/** Its site query of `dou`. */
let siteQueryId: number;
/** The `dou` site query found V1. */
let v1: number;
/** No site query found V2. */
let v2: number;
let v2Posting: number;

beforeAll(async () => {
  prisma = new PrismaService();
  app = await createTestApp({ verifier });
});

beforeEach(async () => {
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
  user = USER_B;
  await addSearch('vue');
  user = USER_A;
  searchRequestId = await addSearch('react');
  const siteQuery = await prisma.siteQuery.findFirstOrThrow({
    where: { site: 'dou', keyword: 'react' },
  });
  siteQueryId = siteQuery.id;
  const posting = await addPosting(prisma);
  v1 = posting.vacancyId;
  await addMatch(posting.id, new Date(Date.now() - HOUR_MS));
  ({ vacancyId: v2, id: v2Posting } = await addPosting(prisma));
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
});

/** Saves a search request of the session user and gives its ID. */
async function addSearch(keyword: string): Promise<number> {
  const res = await request(app.getHttpServer())
    .post('/search-requests')
    .send({
      keywords: [keyword],
      excludeWords: [],
      minSalaryUsd: null,
      siteFilters: [],
    })
    .expect(201);
  return res.body.data.id;
}

/** The `dou` site query of `react` found the posting at `createdAt`. */
async function addMatch(postingId: number, createdAt: Date): Promise<void> {
  await prisma.postingMatch.create({
    data: { siteQueryId, postingId, createdAt },
  });
}

async function removeSearch(): Promise<void> {
  await request(app.getHttpServer())
    .delete(`/search-requests/${searchRequestId}`)
    .expect(204);
}

function put(vacancyId: number, body: Record<string, unknown>) {
  return request(app.getHttpServer())
    .put(`/vacancies/${vacancyId}/status`)
    .send(body);
}

/** The statuses of the events, in the order of their IDs. */
async function eventStatuses(): Promise<string[]> {
  const rows = await prisma.userVacancyEvent.findMany({
    orderBy: { id: 'asc' },
  });
  return rows.map((row) => row.status);
}

describe('Set the status of a vacancy', () => {
  it('First status', async () => {
    const res = await put(v1, { status: 'viewed' });

    expect(res.status).toBe(204);
    const rows = await prisma.userVacancy.findMany();
    expect(rows).toEqual([
      {
        userId: USER_A.id,
        vacancyId: v1,
        status: 'viewed',
        createdAt: expect.any(Date),
        updatedAt: rows[0]?.createdAt,
      },
    ]);
    expect(await eventStatuses()).toEqual(['viewed']);
  });

  it('Next status keeps the history', async () => {
    await put(v1, { status: 'viewed' }).expect(204);
    const first = await prisma.userVacancy.findFirstOrThrow();

    await put(v1, { status: 'applied' }).expect(204);
    await put(v1, { status: 'hr_interview' }).expect(204);

    const rows = await prisma.userVacancy.findMany();
    expect(rows.map((row) => row.status)).toEqual(['hr_interview']);
    expect(rows[0]?.createdAt).toEqual(first.createdAt);
    expect(rows[0]?.updatedAt.getTime()).toBeGreaterThan(
      first.updatedAt.getTime(),
    );
    expect(await eventStatuses()).toEqual([
      'viewed',
      'applied',
      'hr_interview',
    ]);
  });

  it('Same status makes no event', async () => {
    await put(v1, { status: 'applied' }).expect(204);

    const results = await Promise.all(
      Array.from({ length: 5 }, () => put(v1, { status: 'applied' })),
    );

    expect(results.map((res) => res.status)).toEqual(Array(5).fill(204));
    expect(await eventStatuses()).toEqual(['applied']);
  });

  it('Wrong status is refused (SEC-02.1)', async () => {
    for (const body of [
      { status: 'new' },
      { status: 'interview' },
      { status: 'applied', userId: USER_B.id },
    ]) {
      const res = await put(v1, body);

      expectSafeError(res, 400);
      expect(res.body.metadata.errorCode).toBe('VALIDATION_FAILED');
    }
    expect(await prisma.userVacancy.count()).toBe(0);
  });

  it('Anonymous user cannot set a status (SEC-01.3)', async () => {
    user = null;

    expectSafeError(await put(v1, { status: 'applied' }), 401);
  });

  it('Cross-site request cannot set a status (SEC-01.12)', async () => {
    const res = await crossSite(put(v1, { status: 'applied' }));

    expectSafeError(res, 403);
    expect(await prisma.userVacancy.count()).toBe(0);
  });
});

describe('Access to a vacancy', () => {
  it('Other user has no access (SEC-01.1)', async () => {
    // Also when another customer has a status for the vacancy.
    await put(v1, { status: 'viewed' }).expect(204);
    user = USER_B;

    const res = await put(v1, { status: 'applied' });

    expectSafeError(res, 404);
    expect(res.body).toMatchObject({ message: `Vacancy ${v1} not found` });
    const rows = await prisma.userVacancy.findMany();
    expect(rows.map((row) => [row.userId, row.status])).toEqual([
      [USER_A.id, 'viewed'],
    ]);
  });

  it('Vacancy that no search found (SEC-01.2)', async () => {
    expectSafeError(await put(v2, { status: 'applied' }), 404);
    expectSafeError(await put(999_999, { status: 'applied' }), 404);
  });

  it('Vacancy that the site query found after the end of the link (SEC-01.1)', async () => {
    await removeSearch();
    await addMatch(v2Posting, new Date(Date.now() + 1000));

    expectSafeError(await put(v2, { status: 'applied' }), 404);
  });

  it('Deleted search request keeps the access', async () => {
    await removeSearch();

    await put(v1, { status: 'offer' }).expect(204);
  });

  it('Status keeps the access', async () => {
    await put(v1, { status: 'applied' }).expect(204);
    await prisma.postingMatch.deleteMany();

    await put(v1, { status: 'offer' }).expect(204);
  });
});

describe('Statuses go with the account', () => {
  it('Deleted account has no statuses', async () => {
    await put(v1, { status: 'applied' }).expect(204);

    await request(app.getHttpServer()).delete('/me').expect(204);

    expect(await prisma.userVacancy.count()).toBe(0);
    expect(await prisma.userVacancyEvent.count()).toBe(0);
    expect(await prisma.vacancy.count({ where: { id: v1 } })).toBe(1);
  });
});
