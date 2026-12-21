import { randomUUID } from 'node:crypto';
import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import type { AlertEvent, AlertPort } from '../src/alerts/alert-port.js';
import { parseEnv } from '../src/common/config/env.js';
import { PrismaService } from '../src/common/database/prisma.service.js';
import type { JobHandler } from '../src/common/queue/job-handler.js';
import {
  JOB_HANDLERS,
  PG_BOSS_FACTORY,
} from '../src/common/queue/queue.service.js';
import type { Prisma } from '../src/generated/prisma/client.js';
import { StaleCheckJob } from '../src/scrape/stale-check.job.js';
import { WorkerModule } from '../src/worker.module.js';

// Database test of change 261217-1357. Names come from
// openspec/changes/261217-1357-scrape-status/specs/scrape-status/spec.md.
// The job runs with a fake pg-boss job and a fake ALERT_PORT.

const NOW = new Date('2026-12-17T08:30:00Z');

let prisma: PrismaService;
/** The events of the fake ALERT_PORT. */
let events: AlertEvent[];
const alerts: AlertPort = {
  send: async (event) => {
    events.push(event);
  },
};
let moduleRef: TestingModule | undefined;

beforeAll(() => {
  prisma = new PrismaService();
});

beforeEach(async () => {
  await prisma.$executeRaw`TRUNCATE site_query, scrape_cycle, scrape_run RESTART IDENTITY CASCADE`;
  events = [];
  // The cycle 12.
  await prisma.scrapeCycle.create({
    data: {
      id: 12,
      slot: new Date('2026-12-17T08:00:00Z'),
      startedAt: new Date('2026-12-17T08:00:00Z'),
      deadlineAt: new Date('2026-12-17T08:50:00Z'),
    },
  });
});

afterEach(async () => {
  await moduleRef?.close();
  moduleRef = undefined;
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

afterAll(async () => {
  await prisma.$disconnect();
});

/** A running run of the cycle 12, started at 08:00:05. */
function makeRun(data: Partial<Prisma.ScrapeRunUncheckedCreateInput>) {
  return prisma.scrapeRun.create({
    data: {
      site: 'djinni',
      kind: 'cycle',
      cycleId: 12,
      jobId: randomUUID(),
      status: 'running',
      startedAt: new Date('2026-12-17T08:00:05Z'),
      ...data,
    },
  });
}

/** Runs the stale check at `now` with a fake pg-boss job. */
async function runStaleCheck(): Promise<void> {
  vi.setSystemTime(NOW);
  await new StaleCheckJob(prisma, alerts).handle({
    id: randomUUID(),
    data: undefined,
    signal: new AbortController().signal,
  });
  vi.useRealTimers();
}

describe('Stale check', () => {
  it('Stale run sends job.stale', async () => {
    await makeRun({
      id: 40,
      queriesDone: 3,
      queriesTotal: 12,
      heartbeatAt: new Date('2026-12-17T08:26:00Z'),
    });
    await makeRun({
      id: 41,
      site: 'dou',
      heartbeatAt: new Date('2026-12-17T08:29:30Z'),
    });

    await runStaleCheck();

    expect(events).toEqual([
      {
        type: 'job.stale',
        level: 'critical',
        site: 'djinni',
        cycleId: 12,
        runId: 40,
        details: {
          queriesDone: 3,
          queriesTotal: 12,
          heartbeatAt: '2026-12-17T08:26:00.000Z',
        },
      },
    ]);
    const run = await prisma.scrapeRun.findUniqueOrThrow({ where: { id: 40 } });
    expect(run.status).toBe('running');
    expect(run.finishedAt).toBeNull();
  });

  it('Long run is stale after the expiration time', async () => {
    await makeRun({
      id: 42,
      kind: 'query',
      cycleId: null,
      startedAt: new Date('2026-12-17T06:20:00Z'),
      heartbeatAt: new Date('2026-12-17T08:29:50Z'),
    });

    await runStaleCheck();

    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      type: 'job.stale',
      site: 'djinni',
      cycleId: null,
      runId: 42,
    });
  });

  it('Stale check has its schedule', async () => {
    // The handlers are made with no pg-boss: compile() sends no query.
    const fakeBoss = { on: vi.fn(), stop: vi.fn(async () => undefined) };
    moduleRef = await Test.createTestingModule({
      imports: [WorkerModule.register(parseEnv())],
    })
      .overrideProvider(PG_BOSS_FACTORY)
      .useValue(() => fakeBoss)
      .compile();
    const handlers = moduleRef.get<readonly JobHandler[]>(JOB_HANDLERS, {
      strict: false,
    });

    const staleCheck = handlers.find((h) => h.queue === 'scrape-stale-check');

    expect(staleCheck).toBeDefined();
    expect(staleCheck?.schedule).toBe('*/5 * * * *');
    expect(staleCheck?.queueOptions).toEqual({ retryLimit: 0 });
  });
});
