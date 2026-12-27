import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { PrismaService } from '../src/common/database/prisma.service.js';
import { crossSite } from './helpers/cross-site.js';
import { expectSafeError } from './helpers/expect-safe.js';
import { createTestApp } from './helpers/test-app.js';

// Database test (http) of change 261226-1416. Names come from
// openspec/specs/email-unsubscribe/spec.md.
// The app has the real SessionVerifier, and no request has a session.

const U1 = '01900000-0000-7000-8000-000000000001';
const U2 = '01900000-0000-7000-8000-000000000002';
const T1 = randomUUID();
const SINCE = new Date('2026-12-20T10:00:00Z');

let prisma: PrismaService;
let app: INestApplication<App>;

beforeAll(async () => {
  prisma = new PrismaService();
  app = await createTestApp();
});

beforeEach(async () => {
  // CASCADE also empties `notification_setting` and `email_digest`.
  await prisma.$executeRaw`TRUNCATE app_user CASCADE`;
  for (const id of [U1, U2]) {
    await prisma.user.create({
      data: {
        id,
        email: 'u@example.com',
        name: 'U',
        notifications: { create: { emailDigestSince: SINCE } },
      },
    });
  }
  await prisma.emailDigest.create({
    data: {
      id: T1,
      userId: U1,
      day: new Date('2026-12-25'),
      status: 'sent',
      foundUntil: SINCE,
      sentAt: SINCE,
    },
  });
  vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
});

const post = () =>
  request(app.getHttpServer()).post('/email-digests/unsubscribe');
const unsubscribe = (body: object) => post().send(body);

/** The customers with the digest on. */
async function usersWithDigest(): Promise<string[]> {
  const rows = await prisma.notificationSetting.findMany({
    where: { emailDigestSince: { not: null } },
    orderBy: { userId: 'asc' },
  });
  return rows.map(({ userId }) => userId);
}

describe('Turn the digest off with a token', () => {
  it('Token turns the digest off', async () => {
    const res = await unsubscribe({ token: T1 });

    expect(res.status).toBe(204);
    expect(await usersWithDigest()).toEqual([U2]);
  });

  it('Second click is not an error', async () => {
    await unsubscribe({ token: T1 });

    expect((await unsubscribe({ token: T1 })).status).toBe(204);
  });

  it('Unknown token (SEC-01.2)', async () => {
    expectSafeError(await unsubscribe({ token: randomUUID() }), 404);

    expect(await usersWithDigest()).toEqual([U1, U2]);
  });

  it('Wrong token is refused (SEC-02.1)', async () => {
    for (const body of [{}, { token: 'abc' }, { token: T1, userId: U2 }]) {
      expectSafeError(await unsubscribe(body), 400);
    }

    expect(await usersWithDigest()).toEqual([U1, U2]);
  });

  it('Form body is refused (SEC-01.11)', async () => {
    const res = await post().type('form').send({ token: T1 });

    expectSafeError(res, 415);
  });

  it('Request from another site is refused (SEC-01.12)', async () => {
    expectSafeError(await crossSite(unsubscribe({ token: T1 })), 403);
  });
});
