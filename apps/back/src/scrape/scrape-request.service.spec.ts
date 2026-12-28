import { Test } from '@nestjs/testing';
import { QueueModule } from '../common/queue/queue.module.js';
import { PG_BOSS_FACTORY } from '../common/queue/queue.service.js';
import { SITE_IDS } from '../site-query/site-query.types.js';
import { ScrapeRequestService } from './scrape-request.service.js';
import { siteQueueDefinitions } from './scrape-queues.js';

// Unit tests of change 261217-1325. Names come from
// openspec/changes/261217-1325-scrape-runs/specs/scrape-run/spec.md.

/** A fake pg-boss of the API: it has each queue already. */
function fakeBoss() {
  return {
    on: vi.fn(),
    start: vi.fn(async () => undefined),
    stop: vi.fn(async () => undefined),
    getQueue: vi.fn(async (name: string) => ({ name, policy: 'stately' })),
    createQueue: vi.fn(async () => undefined),
    send: vi.fn(async () => 'job-1'),
  };
}

let boss: ReturnType<typeof fakeBoss>;

afterEach(() => {
  vi.unstubAllEnvs();
});

/** Builds ScrapeRequestService with the queue of the API, as AppModule does. */
async function build(): Promise<ScrapeRequestService> {
  boss = fakeBoss();
  const moduleRef = await Test.createTestingModule({
    imports: [QueueModule.forApi(siteQueueDefinitions(SITE_IDS))],
    providers: [ScrapeRequestService],
  })
    .overrideProvider(PG_BOSS_FACTORY)
    .useValue(() => boss)
    .compile();
  await moduleRef.init();
  return moduleRef.get(ScrapeRequestService);
}

describe('Request of a new site query', () => {
  it('API sends a query job', async () => {
    vi.stubEnv('SCRAPER_SITES', 'dou');
    const service = await build();

    await service.requestNewQuery({ id: 7, site: 'dou' });

    expect(boss.send).toHaveBeenCalledWith(
      'scrape-site-dou',
      { kind: 'query', site: 'dou', siteQueryId: 7 },
      { singletonKey: 'query-7' },
    );
  });

  it('Disabled site gets no query job', async () => {
    vi.stubEnv('SCRAPER_SITES', 'dou');
    const service = await build();

    await service.requestNewQuery({ id: 8, site: 'djinni' });

    expect(boss.send).not.toHaveBeenCalled();
  });
});
