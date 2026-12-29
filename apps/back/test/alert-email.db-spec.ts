import { Logger } from '@nestjs/common';
import { AlertEmailJob } from '../src/alerts/alert-email.job.js';
import { PrismaService } from '../src/common/database/prisma.service.js';
import { EmailError } from '../src/common/email/email-error.js';
import type { EmailSender } from '../src/common/email/email-sender.js';

// Database test of change 261229-1509. Names come from openspec/specs/scrape-alerts/spec.md.

const NOW = new Date('2026-12-29T08:10:00Z');

let prisma: PrismaService;
let job: AlertEmailJob;
/** The fake EMAIL_SENDER: it accepts each message. */
const send = vi.fn<EmailSender['send']>();

beforeAll(() => {
  prisma = new PrismaService();
  job = new AlertEmailJob(prisma, { send });
});

beforeEach(async () => {
  await prisma.$executeRaw`TRUNCATE alert_event RESTART IDENTITY`;
  send.mockReset().mockResolvedValue(undefined);
  vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

afterAll(async () => {
  await prisma.$disconnect();
});

/** `row1` of the spec. */
function addRow1() {
  return prisma.alertEvent.create({
    data: {
      type: 'site.blocked',
      level: 'critical',
      site: 'dou',
      cycleId: 5,
      runId: 9,
      dedupKey: 'site.blocked|dou|cycle-5',
      details: { errorKind: 'block' },
      createdAt: new Date('2026-12-29T08:05:00Z'),
    },
  });
}

/** `row2` of the spec. */
function addRow2() {
  return prisma.alertEvent.create({
    data: {
      type: 'cycle.degraded',
      level: 'warning',
      site: 'happymonday',
      cycleId: 5,
      runId: 11,
      dedupKey: 'cycle.degraded|happymonday|cycle-5',
      details: { previousFound: 242 },
      createdAt: new Date('2026-12-29T08:06:00Z'),
    },
  });
}

function rows() {
  return prisma.alertEvent.findMany({ orderBy: { id: 'asc' } });
}

describe('Email of the new alerts', () => {
  it('Two new alerts give one email', async () => {
    await addRow1();
    await addRow2();

    await job.handle();

    expect(send).toHaveBeenCalledTimes(1);
    const [message, key] = send.mock.calls[0];
    expect(message).toMatchObject({
      from: 'Houndex alerts <alerts@digest.houndex.online>',
      to: 'support@houndex.online',
      subject: 'Houndex: 2 alerts',
    });
    expect(key).toBe('alert-email/1-2-2');
    for (const row of await rows()) expect(row.sentAt).toEqual(NOW);
  });

  it('Sent alerts give no email', async () => {
    await addRow1();
    await prisma.alertEvent.updateMany({ data: { sentAt: NOW } });

    await job.handle();

    expect(send).not.toHaveBeenCalled();
  });

  it('Failed send keeps the alerts', async () => {
    const warn = vi.spyOn(Logger.prototype, 'warn').mockReturnValue(undefined);
    await addRow1();
    send.mockRejectedValueOnce(new EmailError('temporary', 'TIMEOUT'));

    await job.handle();

    expect((await rows())[0].sentAt).toBeNull();
    expect(await prisma.alertEvent.count()).toBe(1);
    const lines = warn.mock.calls.filter(([line]) =>
      String(line).includes('temporary'),
    );
    expect(lines).toHaveLength(1);
  });

  it('Repeated send has the same key and the same message', async () => {
    vi.spyOn(Logger.prototype, 'warn').mockReturnValue(undefined);
    await addRow1();
    send.mockRejectedValueOnce(new EmailError('temporary', 'TIMEOUT'));

    await job.handle();
    vi.setSystemTime(new Date('2026-12-29T08:15:00Z'));
    await job.handle();

    expect(send).toHaveBeenCalledTimes(2);
    const [first, second] = send.mock.calls;
    // The same bytes, also the order of the keys (AE4).
    expect(JSON.stringify(second)).toBe(JSON.stringify(first));
    expect((await rows())[0].sentAt).toEqual(new Date('2026-12-29T08:15:00Z'));
  });

  it('Many alerts go out in parts', async () => {
    await prisma.alertEvent.createMany({
      data: Array.from({ length: 60 }, (_, i) => ({
        type: 'job.stale',
        level: 'critical',
        site: 'dou' as const,
        runId: i + 1,
        dedupKey: `job.stale|dou|run-${i + 1}`,
      })),
    });

    await job.handle();

    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0].subject).toBe('Houndex: 50 alerts');
    expect(send.mock.calls[0][1]).toBe('alert-email/1-50-50');
    const waiting = (await rows()).filter((row) => row.sentAt === null);
    expect(waiting.map((row) => row.id)).toEqual([
      51, 52, 53, 54, 55, 56, 57, 58, 59, 60,
    ]);
  });
});
