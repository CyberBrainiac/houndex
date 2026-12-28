import { Logger } from '@nestjs/common';
import type { AlertEvent } from '../src/alerts/alert-port.js';
import { OutboxAlertService } from '../src/alerts/outbox-alert.service.js';
import { PrismaService } from '../src/common/database/prisma.service.js';

// Database test of change 261217-1355. Names come from
// openspec/changes/261217-1355-scrape-alerts/specs/scrape-alerts/spec.md.

const blockedEvent: AlertEvent = {
  type: 'site.blocked',
  level: 'critical',
  site: 'dou',
  cycleId: 5,
  runId: 9,
  details: { errorKind: 'block' },
};

let prisma: PrismaService;
let alerts: OutboxAlertService;
let errorLines: ReturnType<typeof vi.spyOn>;
let warnLines: ReturnType<typeof vi.spyOn>;

beforeAll(() => {
  prisma = new PrismaService();
  alerts = new OutboxAlertService(prisma);
});

beforeEach(async () => {
  await prisma.$executeRaw`TRUNCATE alert_event RESTART IDENTITY`;
  errorLines = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
  warnLines = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await prisma.$disconnect();
});

/** The text of the arguments of the log calls. */
function logText(spy: { mock: { calls: unknown[][] } }): string[] {
  return spy.mock.calls.map((call) => JSON.stringify(call));
}

describe('Alert outbox', () => {
  it('Critical event is saved and logged', async () => {
    await alerts.send(blockedEvent);

    const rows = await prisma.alertEvent.findMany();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      type: 'site.blocked',
      level: 'critical',
      site: 'dou',
      cycleId: 5,
      runId: 9,
      dedupKey: 'site.blocked|dou|cycle-5',
      details: { errorKind: 'block' },
      sentAt: null,
    });
    const lines = logText(errorLines);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain('Alert site.blocked');
    expect(lines[0]).toContain('dou');
    expect(warnLines).not.toHaveBeenCalled();
  });

  it('Same event in one cycle is sent once', async () => {
    await alerts.send(blockedEvent);
    await alerts.send({ ...blockedEvent, runId: 10 });

    expect(await prisma.alertEvent.count()).toBe(1);
    expect(errorLines).toHaveBeenCalledTimes(1);
    expect(warnLines).not.toHaveBeenCalled();
  });

  it('Event of a query run uses the run', async () => {
    await alerts.send({ ...blockedEvent, cycleId: null });

    const row = await prisma.alertEvent.findFirstOrThrow();
    expect(row.dedupKey).toBe('site.blocked|dou|run-9');
  });

  it('Event of a job uses the job key', async () => {
    await alerts.send({
      type: 'job.dead',
      level: 'critical',
      site: 'dou',
      cycleId: 5,
      runId: null,
      jobKey: 'cycle-5',
      details: { kind: 'cycle', cycleId: 5 },
    });

    const row = await prisma.alertEvent.findFirstOrThrow();
    expect(row.dedupKey).toBe('job.dead|dou|job-cycle-5');
  });

  it('Warning is logged as a warning', async () => {
    await alerts.send({
      type: 'cycle.degraded',
      level: 'warning',
      site: 'dou',
      cycleId: 5,
      runId: 9,
      details: {},
    });

    const lines = logText(warnLines);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain('Alert cycle.degraded');
    expect(errorLines).not.toHaveBeenCalled();
  });
});
