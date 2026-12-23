import type { INestApplication } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { SessionUser } from '../src/common/auth/session-user.js';
import type { SessionVerifier } from '../src/common/auth/session-verifier.js';
import { PrismaService } from '../src/common/database/prisma.service.js';
import { UserAccountService } from '../src/user-account/user-account.service.js';
import type { ProviderProfile } from '../src/user-account/user-account.service.js';
import { crossSite } from './helpers/cross-site.js';
import { expectSafeError } from './helpers/expect-safe.js';
import { createTestApp } from './helpers/test-app.js';

// Database test (http) of change 261223-0911. Names come from
// openspec/changes/261223-0911-user-account/specs/user-account/spec.md.
// The app runs on the test database with a mock SessionVerifier.

const USER_A: SessionUser = {
  id: '01900000-0000-7000-8000-00000000000a',
  roles: [],
};
const USER_B: SessionUser = {
  id: '01900000-0000-7000-8000-00000000000b',
  roles: [],
};
const CREATED_AT = new Date('2026-12-20T08:00:00Z');

const profile: ProviderProfile = {
  provider: 'google',
  providerUserId: 'g-1',
  email: 'new@example.com',
  name: 'New',
};

let prisma: PrismaService;
let app: INestApplication<App>;
let accounts: UserAccountService;
/** The session user of the mock verifier. */
let user: SessionUser | null;
const verifier: SessionVerifier = { verify: async () => user };

beforeAll(async () => {
  prisma = new PrismaService();
  app = await createTestApp({ verifier });
  accounts = app.get(UserAccountService);
});

beforeEach(async () => {
  // CASCADE also empties the tables with data of a customer.
  await prisma.$executeRaw`TRUNCATE app_user CASCADE`;
  vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
  user = USER_A;
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
});

/** Adds the rows of User A and User B, each with one identity. */
async function addUsers(): Promise<void> {
  await prisma.user.create({
    data: {
      id: USER_A.id,
      email: 'a@example.com',
      name: 'Ada',
      createdAt: CREATED_AT,
      identities: { create: { provider: 'google', providerUserId: 'g-a' } },
    },
  });
  await prisma.user.create({
    data: {
      id: USER_B.id,
      email: 'b@example.com',
      name: 'Bob',
      identities: { create: { provider: 'google', providerUserId: 'g-b' } },
    },
  });
}

/** The IDs of the customers in the database. */
async function userIds(): Promise<string[]> {
  const rows = await prisma.user.findMany({ orderBy: { id: 'asc' } });
  return rows.map((row) => row.id);
}

describe('Customer of a provider profile', () => {
  it('First sign-in creates the customer', async () => {
    const before = Date.now();

    const result = await accounts.signIn(profile);

    const rows = await prisma.user.findMany({ include: { identities: true } });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      id: result.id,
      email: 'new@example.com',
      name: 'New',
      roles: [],
    });
    expect(rows[0]?.lastSignInAt?.getTime()).toBeGreaterThanOrEqual(before);
    expect(rows[0]?.identities).toMatchObject([
      { provider: 'google', providerUserId: 'g-1' },
    ]);
    expect(result).toEqual({ id: expect.any(String), roles: [] });
  });

  it('Next sign-in updates the customer', async () => {
    const first = await accounts.signIn(profile);
    // The developer gives the role with SQL (UA4).
    await prisma.user.update({
      where: { id: first.id },
      data: { roles: ['admin'], lastSignInAt: CREATED_AT },
    });

    // A name over the limit of the column is cut.
    const next = await accounts.signIn({
      ...profile,
      email: 'other@example.com',
      name: 'n'.repeat(120),
    });

    expect(next).toEqual({ id: first.id, roles: ['admin'] });
    const row = await prisma.user.findUniqueOrThrow({
      where: { id: first.id },
    });
    expect(row.email).toBe('other@example.com');
    expect(row.name).toBe('n'.repeat(100));
    expect(row.lastSignInAt?.getTime()).toBeGreaterThan(CREATED_AT.getTime());
  });

  it('Same email of another identity makes another customer', async () => {
    const first = await accounts.signIn(profile);

    const other = await accounts.signIn({ ...profile, providerUserId: 'g-2' });

    expect(other.id).not.toBe(first.id);
  });

  it('Parallel first sign-ins make one customer', async () => {
    const results = await Promise.all(
      Array.from({ length: 5 }, () => accounts.signIn(profile)),
    );

    expect(new Set(results.map((result) => result.id)).size).toBe(1);
    expect(await prisma.user.count()).toBe(1);
  });
});

describe('Read the account', () => {
  it('Customer reads the account', async () => {
    await addUsers();

    const res = await request(app.getHttpServer()).get('/me');

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      id: USER_A.id,
      email: 'a@example.com',
      name: 'Ada',
      roles: [],
      createdAt: '2026-12-20T08:00:00.000Z',
    });
  });

  it('Anonymous user has no account (SEC-01.3)', async () => {
    user = null;

    const res = await request(app.getHttpServer()).get('/me');

    expectSafeError(res, 401);
  });

  it('Session of a deleted account is refused (SEC-10.2)', async () => {
    await addUsers();
    await prisma.user.delete({ where: { id: USER_A.id } });

    const res = await request(app.getHttpServer()).get('/me');

    expectSafeError(res, 401);
    expect(res.body.metadata.errorCode).toBe('UNAUTHORIZED');
  });
});

describe('Delete the account', () => {
  it('Customer deletes the account and its data', async () => {
    await addUsers();

    const res = await request(app.getHttpServer()).delete('/me');

    expect(res.status).toBe(204);
    expect(await userIds()).toEqual([USER_B.id]);
    const identities = await prisma.userIdentity.findMany();
    expect(identities.map((row) => row.userId)).toEqual([USER_B.id]);
  });

  it('Anonymous user cannot delete an account (SEC-01.3)', async () => {
    await addUsers();
    user = null;

    const res = await request(app.getHttpServer()).delete('/me');

    expectSafeError(res, 401);
    expect(await userIds()).toEqual([USER_A.id, USER_B.id]);
  });

  it('Cross-site request cannot delete the account (SEC-01.12)', async () => {
    await addUsers();

    const res = await crossSite(request(app.getHttpServer()).delete('/me'));

    expectSafeError(res, 403);
    expect(await userIds()).toContain(USER_A.id);
  });

  it('User ID in the query changes nothing (SEC-01.5)', async () => {
    await addUsers();

    await request(app.getHttpServer()).delete(`/me?userId=${USER_B.id}`);

    expect(await userIds()).toContain(USER_B.id);
  });
});
