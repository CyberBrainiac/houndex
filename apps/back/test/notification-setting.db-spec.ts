import type { INestApplication } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { SessionUser } from '../src/common/auth/session-user.js';
import type { SessionVerifier } from '../src/common/auth/session-verifier.js';
import { PrismaService } from '../src/common/database/prisma.service.js';
import { crossSite } from './helpers/cross-site.js';
import { expectSafeError } from './helpers/expect-safe.js';
import { createTestApp } from './helpers/test-app.js';

// Database test (http) of the changes 261226-1414 and 261226-1417. Names come from
// openspec/specs/notification-setting/spec.md.
// The app runs on the test database with a mock SessionVerifier.

const U1: SessionUser = {
  id: '01900000-0000-7000-8000-000000000001',
  roles: [],
};
const U2: SessionUser = {
  id: '01900000-0000-7000-8000-000000000002',
  roles: [],
};
const NO_ACCOUNT: SessionUser = {
  id: '01900000-0000-7000-8000-000000000003',
  roles: [],
};
const SINCE = new Date('2026-12-20T10:00:00Z');

let prisma: PrismaService;
let app: INestApplication<App>;
/** The session user of the mock verifier. */
let user: SessionUser | null;
const verifier: SessionVerifier = { verify: async () => user };

beforeAll(async () => {
  prisma = new PrismaService();
  app = await createTestApp({ verifier });
});

beforeEach(async () => {
  // CASCADE also empties `notification_setting`.
  await prisma.$executeRaw`TRUNCATE app_user CASCADE`;
  await prisma.user.createMany({
    data: [
      { id: U1.id, email: 'u1@example.com', name: 'U1' },
      { id: U2.id, email: 'u2@example.com', name: 'U2' },
    ],
  });
  vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
  user = U1;
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
});

const read = () => request(app.getHttpServer()).get('/notification-settings');
const save = (body: object) =>
  request(app.getHttpServer()).put('/notification-settings').send(body);

async function turnOn({ id }: SessionUser): Promise<void> {
  await prisma.notificationSetting.create({
    data: { userId: id, emailDigestSince: SINCE },
  });
}

/** `email_digest_since` of the customer, `undefined` with no row. */
async function sinceOf({ id }: SessionUser): Promise<Date | null | undefined> {
  const row = await prisma.notificationSetting.findUnique({
    where: { userId: id },
  });
  return row?.emailDigestSince;
}

describe('Read the notification settings', () => {
  it('First settings are off', async () => {
    const res = await read();

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ emailDigest: false, emailStopped: false });
  });

  it('Settings of another customer stay private (SEC-01.1)', async () => {
    await turnOn(U1);
    user = U2;

    const res = await read();

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ emailDigest: false, emailStopped: false });
  });

  it('Read with no session (SEC-01.3)', async () => {
    user = null;

    expectSafeError(await read(), 401);
  });
});

describe('Change the notification settings', () => {
  it('Customer turns the digest on', async () => {
    const before = Date.now();

    const res = await save({ emailDigest: true });

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ emailDigest: true, emailStopped: false });
    const since = (await sinceOf(U1))?.getTime();
    expect(since).toBeGreaterThanOrEqual(before);
    expect(since).toBeLessThanOrEqual(Date.now());
    expect((await read()).body.data).toEqual({
      emailDigest: true,
      emailStopped: false,
    });
  });

  it('Second save keeps the time', async () => {
    await turnOn(U1);

    await save({ emailDigest: true });

    expect(await sinceOf(U1)).toEqual(SINCE);
  });

  it('Customer turns the digest off', async () => {
    await turnOn(U1);
    await turnOn(U2);

    const res = await save({ emailDigest: false });

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ emailDigest: false, emailStopped: false });
    expect(await sinceOf(U1)).toBeNull();
    expect(await sinceOf(U2)).toEqual(SINCE);
  });

  it('Wrong settings are refused (SEC-02.1)', async () => {
    for (const body of [
      {},
      { emailDigest: 'yes' },
      { emailDigest: true, userId: U2.id },
    ]) {
      expectSafeError(await save(body), 400);
    }

    expect(await prisma.notificationSetting.count()).toBe(0);
  });

  it('Change with no session (SEC-01.3)', async () => {
    user = null;

    expectSafeError(await save({ emailDigest: true }), 401);
  });

  it('Change from another site is refused (SEC-01.12)', async () => {
    expectSafeError(await crossSite(save({ emailDigest: true })), 403);

    expect(await prisma.notificationSetting.count()).toBe(0);
  });

  it('Session of a deleted account', async () => {
    user = NO_ACCOUNT;

    expectSafeError(await save({ emailDigest: true }), 401);
  });

  it('Settings go away with the account', async () => {
    await turnOn(U1);

    const res = await request(app.getHttpServer()).delete('/me');

    expect(res.status).toBe(204);
    expect(await sinceOf(U1)).toBeUndefined();
  });
});

describe('Stopped email in the settings', () => {
  /** An event of the email service turned the digest off. */
  async function stop(emailStopReason: 'bounced' | 'complained') {
    await prisma.notificationSetting.create({
      data: { userId: U1.id, emailStopReason },
    });
  }

  it('Settings tell about the stopped email', async () => {
    await stop('bounced');

    const res = await read();

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ emailDigest: false, emailStopped: true });
  });

  it('Customer turns a stopped digest on again', async () => {
    await stop('complained');

    const res = await save({ emailDigest: true });

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ emailDigest: true, emailStopped: false });
    const row = await prisma.notificationSetting.findUniqueOrThrow({
      where: { userId: U1.id },
    });
    expect(row.emailStopReason).toBeNull();
  });
});
