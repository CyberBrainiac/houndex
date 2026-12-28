import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import { parseEnv } from '../common/config/env.js';
import type { JobHandler } from '../common/queue/job-handler.js';
import {
  JOB_HANDLERS,
  PG_BOSS_FACTORY,
} from '../common/queue/queue.service.js';
import { WorkerModule } from '../worker.module.js';

// Unit tests of change 261217-1325. Names come from
// openspec/changes/261217-1325-scrape-runs/specs/scrape-run/spec.md.

// The handlers are made with no database: compile() starts no pg-boss and sends no query.
const fakeBoss = { on: vi.fn(), stop: vi.fn(async () => undefined) };

let moduleRef: TestingModule | undefined;

afterEach(async () => {
  await moduleRef?.close();
  moduleRef = undefined;
  vi.unstubAllEnvs();
});

/** Builds the handlers of worker.module.ts with the env of the test. */
async function buildHandlers(): Promise<readonly JobHandler[]> {
  moduleRef = await Test.createTestingModule({
    imports: [WorkerModule.register(parseEnv())],
  })
    .overrideProvider(PG_BOSS_FACTORY)
    .useValue(() => fakeBoss)
    .compile();
  return moduleRef.get<readonly JobHandler[]>(JOB_HANDLERS, { strict: false });
}

/** The site queues of the handlers, in the order of the list. */
function siteQueues(handlers: readonly JobHandler[]): JobHandler[] {
  return handlers.filter((h) => h.queue.startsWith('scrape-site-'));
}

describe('Cycle start', () => {
  it('Cycle job has the Kyiv schedule', async () => {
    const handlers = await buildHandlers();

    const cycle = handlers.find((h) => h.queue === 'scrape-cycle');

    expect(cycle).toBeDefined();
    expect(cycle?.schedule).toBe('0 10,18 * * *');
  });
});

describe('Site queues', () => {
  it('Enabled sites get their queues', async () => {
    vi.stubEnv('SCRAPER_SITES', 'djinni,dou,happymonday');

    const queues = siteQueues(await buildHandlers());

    expect(queues.map((h) => h.queue)).toEqual([
      'scrape-site-djinni',
      'scrape-site-dou',
      'scrape-site-happymonday',
    ]);
    // The site queues also have `deadLetter` (openspec change 261217-1355, AL6).
    for (const handler of queues) {
      expect(handler.queueOptions).toMatchObject({
        policy: 'stately',
        retryLimit: 2,
        retryDelay: 120,
        expireInSeconds: 7200,
        heartbeatSeconds: 60,
      });
    }
  });

  it('Disabled site gets no queue', async () => {
    vi.stubEnv('SCRAPER_SITES', 'dou');

    const queues = siteQueues(await buildHandlers());

    expect(queues.map((h) => h.queue)).toEqual(['scrape-site-dou']);
  });
});
