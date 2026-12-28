import { Logger } from '@nestjs/common';
import type { AlertEvent, AlertPort } from '../src/alerts/alert-port.js';
import { PrismaService } from '../src/common/database/prisma.service.js';
import { EmailError } from '../src/common/email/email-error.js';
import type { EmailErrorKind } from '../src/common/email/email-error.js';
import type {
  EmailMessage,
  EmailSender,
} from '../src/common/email/email-sender.js';
import type { JobContext } from '../src/common/queue/job-handler.js';
import { EmailDigestJob } from '../src/email-digest/email-digest.job.js';
import type { SiteId } from '../src/site-query/site-query.types.js';
import { VacancyFeedService } from '../src/vacancy-feed/vacancy-feed.service.js';
import { addPosting } from './helpers/add-posting.js';

// Database test of the changes 261226-1415 and 261226-1416. Names come from
// openspec/specs/email-digest/spec.md.
// The job runs on the test database with a fake EmailSender and a fake AlertPort.

const NOW = new Date('2026-12-26T17:00:00Z');
const DAY_MS = 24 * 60 * 60 * 1000;
const SINCE = new Date('2026-12-20T10:00:00Z');
const FOUND_AT = new Date('2026-12-26T08:00:00Z');
const U1_EMAIL = 'anna@example.com';
const V1_TITLE = 'Node.js Developer V1';

interface Customer {
  readonly id: string;
  readonly searchRequestId: number;
  readonly siteQueryId: number;
  readonly vacancyId: number;
}

let prisma: PrismaService;
/** The emails and the keys that the sender got, also the ones of a failed send. */
let calls: { message: EmailMessage; key: string }[];
/** The error of the sender for an address. */
let failures: Map<string, EmailErrorKind>;
let alerts: AlertEvent[];
let logs: string[];
let u1: Customer;

const sender: EmailSender = {
  async send(message, key) {
    calls.push({ message, key });
    const kind = failures.get(message.to);
    if (kind) throw new EmailError(kind, 'test');
  },
};
const alertPort: AlertPort = {
  async send(event) {
    alerts.push(event);
  },
};

beforeAll(() => {
  prisma = new PrismaService();
});

beforeEach(async () => {
  // Only Date is fake: the database needs the real timers.
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  // CASCADE also empties `email_digest` and the other tables with data of a customer.
  await prisma.$executeRaw`TRUNCATE app_user, vacancy, site_query RESTART IDENTITY CASCADE`;
  calls = [];
  failures = new Map();
  alerts = [];
  logs = [];
  for (const level of ['log', 'warn', 'error'] as const) {
    vi.spyOn(Logger.prototype, level).mockImplementation((...args) => {
      logs.push(args.map(String).join(' '));
    });
  }
  u1 = await addCustomer(1, { email: U1_EMAIL, title: V1_TITLE });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

afterAll(async () => {
  await prisma.$disconnect();
});

/** The site query of the customer found the posting. */
async function addMatch(
  siteQueryId: number,
  postingId: number,
  createdAt: Date,
): Promise<void> {
  await prisma.postingMatch.create({
    data: { siteQueryId, postingId, createdAt },
  });
}

/** A customer with the digest on, one search request with one link, and one new vacancy. */
async function addCustomer(
  number: number,
  { email = `u${number}@example.com`, title = `Vacancy of U${number}` } = {},
): Promise<Customer> {
  const id = `01900000-0000-7000-8000-00000000000${number}`;
  const keyword = `keyword${number}`;
  await prisma.user.create({
    data: {
      id,
      email,
      name: `U${number}`,
      notifications: { create: { emailDigestSince: SINCE } },
    },
  });
  const { id: siteQueryId } = await addSiteQuery('dou', keyword);
  const { id: searchRequestId } = await prisma.searchRequest.create({
    data: { userId: id, keywords: [keyword] },
  });
  await addLink(searchRequestId, siteQueryId);
  const posting = await addPosting(prisma, { title });
  await addMatch(siteQueryId, posting.id, FOUND_AT);
  return { id, searchRequestId, siteQueryId, vacancyId: posting.vacancyId };
}

function addSiteQuery(site: SiteId, keyword: string) {
  return prisma.siteQuery.create({
    data: { site, keyword, hash: `${site}-${keyword}`.padEnd(64, '0') },
  });
}

/** A link that is 10 days old. */
async function addLink(
  searchRequestId: number,
  siteQueryId: number,
): Promise<void> {
  await prisma.searchRequestSiteQuery.create({
    data: {
      searchRequestId,
      siteQueryId,
      createdAt: new Date(NOW.getTime() - 10 * DAY_MS),
    },
  });
}

/** The site query of the customer finds one more vacancy now. */
async function addNewVacancy({ siteQueryId }: Customer): Promise<void> {
  const posting = await addPosting(prisma, { title: 'Second vacancy' });
  await addMatch(siteQueryId, posting.id, new Date('2026-12-26T16:00:00Z'));
}

async function addDigest(
  { id: userId }: Customer,
  day: string,
  status: 'sent' | 'failed' | 'pending',
  foundUntil: string,
): Promise<string> {
  const row = await prisma.emailDigest.create({
    data: {
      userId,
      day: new Date(day),
      status,
      foundUntil: new Date(foundUntil),
      sentAt: status === 'sent' ? new Date(foundUntil) : null,
      ...(status === 'pending' && {
        message: {
          from: 'x',
          to: U1_EMAIL,
          subject: 'Old',
          html: 'x',
          text: 'x',
        },
      }),
    },
  });
  return row.id;
}

/** The digest of the customer of the day. */
function digestOf({ id: userId }: Customer, day = '2026-12-26') {
  return prisma.emailDigest.findUnique({
    where: { userId_day: { userId, day: new Date(day) } },
  });
}

function run(): Promise<void> {
  const job = new EmailDigestJob(
    prisma,
    new VacancyFeedService(prisma),
    sender,
    alertPort,
    'https://app.example',
  );
  const context: JobContext<unknown> = {
    id: 'job-1',
    data: null,
    signal: new AbortController().signal,
  };
  return job.handle(context);
}

/** The addresses in the order of the calls. */
const addresses = () => calls.map(({ message }) => message.to);

describe('Vacancies of a digest', () => {
  it('Customer gets the new vacancies', async () => {
    await run();

    expect(addresses()).toEqual([U1_EMAIL]);
    expect(calls[0]?.message.text).toContain(V1_TITLE);
    const digests = await prisma.emailDigest.findMany();
    expect(digests).toMatchObject([
      {
        userId: u1.id,
        day: new Date('2026-12-26'),
        status: 'sent',
        foundUntil: new Date('2026-12-26T16:55:00Z'),
        sentAt: NOW,
      },
    ]);
  });

  it('No new vacancy sends no email', async () => {
    await addDigest(u1, '2026-12-25', 'sent', '2026-12-26T09:00:00Z');

    await run();

    expect(calls).toEqual([]);
    expect(await digestOf(u1)).toBeNull();
  });

  it('Opened vacancy is not in the digest', async () => {
    await prisma.userVacancy.create({
      data: { userId: u1.id, vacancyId: u1.vacancyId, status: 'viewed' },
    });

    await run();

    expect(calls).toEqual([]);
  });

  it('Old vacancy on a second site is not new', async () => {
    await addDigest(u1, '2026-12-25', 'sent', '2026-12-26T09:00:00Z');
    const { id: djinni } = await addSiteQuery('djinni', 'keyword1');
    await addLink(u1.searchRequestId, djinni);
    const posting = await addPosting(prisma, {
      site: 'djinni',
      vacancyId: u1.vacancyId,
    });
    await addMatch(djinni, posting.id, new Date('2026-12-26T12:00:00Z'));

    await run();

    expect(calls).toEqual([]);
  });

  it('Vacancy before the choice of the customer', async () => {
    await prisma.notificationSetting.update({
      where: { userId: u1.id },
      data: { emailDigestSince: new Date('2026-12-26T09:00:00Z') },
    });

    await run();

    expect(calls).toEqual([]);
  });

  it('Vacancy of a failed digest comes again', async () => {
    await addDigest(u1, '2026-12-25', 'failed', '2026-12-26T09:00:00Z');

    await run();

    expect(calls).toHaveLength(1);
    expect(calls[0]?.message.text).toContain(V1_TITLE);
  });

  it('Digest is off', async () => {
    await prisma.notificationSetting.update({
      where: { userId: u1.id },
      data: { emailDigestSince: null },
    });

    await run();

    expect(calls).toEqual([]);
  });

  it('Vacancies of another customer stay private (SEC-01.1)', async () => {
    await addCustomer(2);

    await run();

    expect(calls).toHaveLength(2);
    const email = calls.find(({ message }) => message.to === U1_EMAIL)?.message;
    expect(email?.text).toContain(V1_TITLE);
    expect(JSON.stringify(email)).not.toContain('Vacancy of U2');
  });
});

describe('One digest a day', () => {
  it('Second run of one day sends nothing', async () => {
    await run();
    await addNewVacancy(u1);

    await run();

    expect(calls).toHaveLength(1);
  });

  it('Retry sends the same email', async () => {
    failures.set(U1_EMAIL, 'temporary');
    await expect(run()).rejects.toThrow();
    await addNewVacancy(u1);
    failures.clear();

    await run();

    expect(calls).toHaveLength(2);
    expect(JSON.stringify(calls[1]?.message)).toBe(
      JSON.stringify(calls[0]?.message),
    );
    const digest = await digestOf(u1);
    expect(digest?.status).toBe('sent');
    expect(calls.map(({ key }) => key)).toEqual([
      `email-digest/${digest?.id}`,
      `email-digest/${digest?.id}`,
    ]);
  });

  it('Saved email goes away (SEC-02.4)', async () => {
    failures.set(U1_EMAIL, 'temporary');
    await expect(run()).rejects.toThrow();
    expect((await digestOf(u1))?.message).toMatchObject({ to: U1_EMAIL });
    failures.clear();

    await run();

    expect((await digestOf(u1))?.message).toBeNull();
  });

  it('Digest of an earlier day is too old', async () => {
    await addDigest(u1, '2026-12-25', 'pending', '2026-12-25T16:55:00Z');

    await run();

    expect(await digestOf(u1, '2026-12-25')).toMatchObject({
      status: 'failed',
      errorKind: 'temporary',
      message: null,
    });
    expect(calls).toHaveLength(1);
    expect(calls[0]?.key).toBe(`email-digest/${(await digestOf(u1))?.id}`);
    expect(alerts).toMatchObject([
      {
        type: 'email.stopped',
        level: 'warning',
        details: { reason: 'temporary' },
      },
    ]);
  });

  it('Day after midnight in UTC', async () => {
    vi.setSystemTime(new Date('2026-12-26T22:30:00Z'));

    await run();

    expect((await digestOf(u1, '2026-12-27'))?.status).toBe('sent');
  });
});

describe('Errors of the digest', () => {
  it('Refused message does not stop the others', async () => {
    const u2 = await addCustomer(2);
    failures.set(U1_EMAIL, 'message');

    await run();

    expect(await digestOf(u1)).toMatchObject({
      status: 'failed',
      errorKind: 'message',
      message: null,
    });
    expect((await digestOf(u2))?.status).toBe('sent');
  });

  it('Used up limit stops the job', async () => {
    const u2 = await addCustomer(2);
    failures.set(U1_EMAIL, 'quota');

    await run();

    expect(calls).toHaveLength(1);
    expect((await digestOf(u1))?.status).toBe('failed');
    expect(await digestOf(u2)).toBeNull();
    expect(alerts).toEqual([
      {
        type: 'email.stopped',
        level: 'critical',
        site: null,
        cycleId: null,
        runId: null,
        jobKey: 'digest-2026-12-26-quota',
        details: { reason: 'quota' },
      },
    ]);
  });

  it('Refused account stops the job', async () => {
    await addCustomer(2);
    failures.set(U1_EMAIL, 'refused');

    await run();

    expect(calls).toHaveLength(1);
    expect(alerts).toMatchObject([
      { type: 'email.stopped', details: { reason: 'refused' } },
    ]);
  });

  it('Temporary error waits for the retry', async () => {
    const u2 = await addCustomer(2);
    failures.set(U1_EMAIL, 'temporary');

    await expect(run()).rejects.toThrow();

    expect((await digestOf(u2))?.status).toBe('sent');
    expect((await digestOf(u1))?.status).toBe('pending');
  });

  it('Three temporary errors stop the loop', async () => {
    failures.set(U1_EMAIL, 'temporary');
    for (const number of [2, 3, 4]) {
      await addCustomer(number);
      failures.set(`u${number}@example.com`, 'temporary');
    }

    await expect(run()).rejects.toThrow();

    expect(calls).toHaveLength(3);
  });

  it('Log has no private data (SEC-10.6)', async () => {
    failures.set(U1_EMAIL, 'message');

    await run();

    expect(logs.length).toBeGreaterThan(0);
    const output = JSON.stringify([logs, alerts]);
    expect(output).not.toContain(U1_EMAIL);
    expect(output).not.toContain(V1_TITLE);
  });
});

describe('Order of the customers', () => {
  it('Customer who waits longer is first', async () => {
    const u2 = await addCustomer(2);
    await addCustomer(3);
    await addDigest(u1, '2026-12-25', 'sent', '2026-12-25T16:55:00Z');
    await addDigest(u2, '2026-12-24', 'sent', '2026-12-24T16:55:00Z');

    await run();

    expect(addresses()).toEqual(['u3@example.com', 'u2@example.com', U1_EMAIL]);
  });
});

describe('Unsubscribe link in the email', () => {
  it('Headers of the mail services', async () => {
    await run();

    const digest = await digestOf(u1);
    expect(calls[0]?.message.headers).toEqual({
      'List-Unsubscribe': `<https://app.example/api/unsubscribe?token=${digest?.id}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    });
  });
});
