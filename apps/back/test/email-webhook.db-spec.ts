import { createHmac, randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { PrismaService } from '../src/common/database/prisma.service.js';
import { expectSafeError } from './helpers/expect-safe.js';
import { createTestApp } from './helpers/test-app.js';

// Database test (http) of change 261226-1417. Names come from
// openspec/specs/email-webhook/spec.md.

// Not a real secret: the example of design.md §2.
const KEY = Buffer.from('0123456789abcdef01234567');
const U1 = '01900000-0000-7000-8000-000000000001';
const U2 = '01900000-0000-7000-8000-000000000002';
const SINCE = new Date('2026-12-20T10:00:00Z');
const D1 = randomUUID();
const D2 = randomUUID();
const EMAIL = 'anna@example.com';

let prisma: PrismaService;
let app: INestApplication<App>;
let logs: string[];

beforeAll(async () => {
  prisma = new PrismaService();
  vi.stubEnv('RESEND_WEBHOOK_SECRET', `whsec_${KEY.toString('base64')}`);
  app = await createTestApp();
});

beforeEach(async () => {
  // CASCADE also empties `notification_setting` and `email_digest`.
  await prisma.$executeRaw`TRUNCATE app_user CASCADE`;
  for (const [id, digestId] of [
    [U1, D1],
    [U2, D2],
  ] as const) {
    await prisma.user.create({
      data: {
        id,
        email: EMAIL,
        name: 'U',
        notifications: { create: { emailDigestSince: SINCE } },
        digests: {
          create: {
            id: digestId,
            day: new Date('2026-12-25'),
            status: 'sent',
            foundUntil: SINCE,
            sentAt: SINCE,
          },
        },
      },
    });
  }
  logs = [];
  for (const level of ['log', 'warn', 'error'] as const) {
    vi.spyOn(Logger.prototype, level).mockImplementation((...args) => {
      logs.push(args.map(String).join(' '));
    });
  }
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
  vi.unstubAllEnvs();
});

/** An event of a digest, as Resend sends it. */
function eventOf(type: string, digestId = D1, data: object = {}): object {
  return {
    type,
    created_at: '2026-12-26T17:01:00.000Z',
    data: { to: [EMAIL], tags: { digest_id: digestId }, ...data },
  };
}
const bounce = (digestId = D1, type = 'Permanent') =>
  eventOf('email.bounced', digestId, { bounce: { type } });

/** The headers of Resend for the raw body, with the current time. */
function signedHeaders(body: string): Record<string, string> {
  const id = 'msg_1';
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = createHmac('sha256', KEY)
    .update(`${id}.${timestamp}.${body}`)
    .digest('base64');
  return {
    'svix-id': id,
    'svix-timestamp': timestamp,
    'svix-signature': `v1,${signature}`,
  };
}

function send(
  event: object,
  headers?: Record<string, string>,
  target = app,
): Promise<request.Response> {
  // The spaces make another text than the one of the JSON parser of the app.
  const body = JSON.stringify(event, null, 2);
  return request(target.getHttpServer())
    .post('/webhooks/resend')
    .set('Content-Type', 'application/json')
    .set(headers ?? signedHeaders(body))
    .send(body);
}

function settingOf(userId: string) {
  return prisma.notificationSetting.findUniqueOrThrow({
    where: { userId },
    select: { emailDigestSince: true, emailStopReason: true },
  });
}
const ON = { emailDigestSince: SINCE, emailStopReason: null };

describe('Events of the email service', () => {
  it('Permanent return turns the digest off', async () => {
    const res = await send(bounce());

    expect(res.status).toBe(200);
    expect(await settingOf(U1)).toEqual({
      emailDigestSince: null,
      emailStopReason: 'bounced',
    });
    expect(await settingOf(U2)).toEqual(ON);
  });

  it('Complaint and blocked address turn the digest off', async () => {
    const complained = await send(eventOf('email.complained'));
    const suppressed = await send(eventOf('email.suppressed', D2));

    expect([complained.status, suppressed.status]).toEqual([200, 200]);
    expect(await settingOf(U1)).toEqual({
      emailDigestSince: null,
      emailStopReason: 'complained',
    });
    expect(await settingOf(U2)).toEqual({
      emailDigestSince: null,
      emailStopReason: 'suppressed',
    });
  });

  it('Short problem changes nothing', async () => {
    const res = await send(bounce(D1, 'Transient'));

    expect(res.status).toBe(200);
    expect(await settingOf(U1)).toEqual(ON);
  });

  it('Unknown event changes nothing', async () => {
    for (const event of [
      { type: 'email.delivered', data: {} },
      { type: 'new.event' },
      bounce(randomUUID()),
      // A tag of another type of email is no digest ID.
      bounce('welcome'),
    ]) {
      expect((await send(event)).status).toBe(200);
    }

    expect(await settingOf(U1)).toEqual(ON);
  });

  it('Wrong signature is refused (SEC-01.3)', async () => {
    const wrong = signedHeaders('{}');

    expectSafeError(await send(bounce(), wrong), 401);
    expectSafeError(await send(bounce(), {}), 401);

    expect(await settingOf(U1)).toEqual(ON);
  });

  it('No secret refuses all messages (SEC-07.3)', async () => {
    vi.stubEnv('RESEND_WEBHOOK_SECRET', undefined);
    const appWithNoSecret = await createTestApp();

    const res = await send(bounce(), undefined, appWithNoSecret);
    await appWithNoSecret.close();

    expectSafeError(res, 503);
    expect(await settingOf(U1)).toEqual(ON);
  });

  it('Log of an event has no address (SEC-10.6)', async () => {
    await send(bounce());

    expect(logs.filter((line) => line.includes('email.bounced'))).toHaveLength(
      1,
    );
    expect(logs.join('\n')).not.toContain(EMAIL);
  });
});
