import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import type { AlertEvent, AlertPort } from '../alerts/alert-port.js';
import { parseEnv } from '../common/config/env.js';
import type { JobHandler } from '../common/queue/job-handler.js';
import {
  JOB_HANDLERS,
  PG_BOSS_FACTORY,
} from '../common/queue/queue.service.js';
import { WorkerModule } from '../worker.module.js';
import { ScrapeDeadJob } from './scrape-dead.job.js';
import type { SiteJobData } from './scrape-queues.js';

// Unit tests of change 261217-1355. Names come from
// openspec/changes/261217-1355-scrape-alerts/specs/scrape-alerts/spec.md.

// The handlers are made with no database: compile() starts no pg-boss and sends no query.
const fakeBoss = { on: vi.fn(), stop: vi.fn(async () => undefined) };

let moduleRef: TestingModule | undefined;

afterEach(async () => {
  await moduleRef?.close();
  moduleRef = undefined;
  vi.unstubAllEnvs();
});

/** A fake ALERT_PORT that keeps the events. */
function fakeAlerts() {
  const events: AlertEvent[] = [];
  const port: AlertPort = {
    send: async (event) => {
      events.push(event);
    },
  };
  return { port, events };
}

/** Handles one dead job with the data. */
async function handleDead(data: SiteJobData): Promise<AlertEvent[]> {
  const { port, events } = fakeAlerts();
  await new ScrapeDeadJob(port).handle({
    id: 'job-1',
    data,
    signal: new AbortController().signal,
  });
  return events;
}

describe('Dead site job alert', () => {
  it('Site queues have the dead-letter queue', async () => {
    vi.stubEnv('SCRAPER_SITES', 'djinni,dou');
    moduleRef = await Test.createTestingModule({
      imports: [WorkerModule.register(parseEnv())],
    })
      .overrideProvider(PG_BOSS_FACTORY)
      .useValue(() => fakeBoss)
      .compile();

    const handlers = moduleRef.get<readonly JobHandler[]>(JOB_HANDLERS, {
      strict: false,
    });

    const byQueue = new Map(handlers.map((h) => [h.queue, h]));
    for (const queue of ['scrape-site-djinni', 'scrape-site-dou']) {
      expect(byQueue.get(queue)?.queueOptions.deadLetter).toBe('scrape-dead');
    }
    expect(byQueue.get('scrape-dead')?.queueOptions).toEqual({
      retryLimit: 0,
    });
  });

  it('Dead cycle job sends job.dead', async () => {
    const events = await handleDead({ kind: 'cycle', site: 'dou', cycleId: 5 });

    expect(events).toEqual([
      {
        type: 'job.dead',
        level: 'critical',
        site: 'dou',
        cycleId: 5,
        runId: null,
        jobKey: 'cycle-5',
        details: { kind: 'cycle', cycleId: 5 },
      },
    ]);
  });

  it('Dead query job sends job.dead', async () => {
    const events = await handleDead({
      kind: 'query',
      site: 'djinni',
      siteQueryId: 7,
    });

    expect(events).toEqual([
      {
        type: 'job.dead',
        level: 'critical',
        site: 'djinni',
        cycleId: null,
        runId: null,
        jobKey: 'query-7',
        details: { kind: 'query', siteQueryId: 7 },
      },
    ]);
  });
});
