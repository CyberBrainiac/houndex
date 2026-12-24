import { randomUUID } from 'node:crypto';
import { Logger } from '@nestjs/common';
import { PrismaService } from '../src/common/database/prisma.service.js';
import type { RunStatus } from '../src/generated/prisma/client.js';
import { AdapterRegistry } from '../src/scrape/engine/adapter-registry.js';
import { ScrapeEngine } from '../src/scrape/engine/scrape-engine.js';
import {
  feedUrl,
  fixture,
  jsonRes,
  testFeedAdapter,
} from '../src/scrape/engine/test-adapter.js';
import type { VacancySink } from '../src/scrape/engine/vacancy-sink.js';
import { RunLogService } from '../src/scrape/run-log.service.js';
import { SavedPagesService } from '../src/scrape/saved-pages.service.js';
import type { SafeFetchFn } from '../src/scrape/scrape-fetcher.js';
import { SnapshotService } from '../src/scrape/snapshot.service.js';
import { SiteFilterService } from '../src/site-filter/site-filter.service.js';
import type { SiteId } from '../src/site-query/site-query.types.js';

// Database test of change 261217-1331. Names come from
// openspec/changes/261217-1331-scrape-engine/specs/scrape-engine/spec.md.
// It checks that `since` comes from the last done run of the site in scrape_run.

let prisma: PrismaService;

beforeAll(() => {
  prisma = new PrismaService();
});

beforeEach(async () => {
  await prisma.$executeRaw`TRUNCATE scrape_cycle, scrape_run, scrape_snapshot RESTART IDENTITY CASCADE`;
  vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await prisma.$disconnect();
});

/** A query run of the site with the status and the start time. */
function makeRun(site: SiteId, status: RunStatus, startedAt: string) {
  return prisma.scrapeRun.create({
    data: {
      site,
      kind: 'query',
      jobId: randomUUID(),
      status,
      startedAt: new Date(startedAt),
    },
  });
}

describe('Feed mode', () => {
  it('Prepare reads the feed since the last run', async () => {
    await makeRun('dou', 'done', '2026-12-17T06:00:00Z');
    await makeRun('dou', 'done', '2026-12-17T08:00:00Z');
    // Not done, or of another site: not the last done run of dou.
    await makeRun('dou', 'failed', '2026-12-17T09:00:00Z');
    await makeRun('djinni', 'done', '2026-12-17T09:30:00Z');
    const current = await makeRun('dou', 'running', '2026-12-17T10:00:00Z');
    const url = feedUrl(null, new Date('2026-12-17T07:50:00Z'));
    const fetch = vi.fn<SafeFetchFn>(async () =>
      jsonRes(fixture('feed-1.json'), url),
    );
    // A fake sink: this test checks only the feed request.
    const save = vi.fn<VacancySink['save']>(async (_site, _query, drafts) =>
      drafts.map(() => 'new' as const),
    );
    const sink: VacancySink = {
      needDetail: async () => new Set(),
      save,
      matchFeed: async () => ({ found: 0, newCount: 0 }),
    };
    const engine = new ScrapeEngine(
      new AdapterRegistry([testFeedAdapter()]),
      sink,
      new SnapshotService(prisma),
      new RunLogService(prisma),
      fetch,
      new SiteFilterService(prisma),
      // Off: the tests run outside development.
      new SavedPagesService('unused'),
    );
    const session = engine.startRun('dou', {
      run: { id: current.id, cycleId: null, site: 'dou' },
      signal: new AbortController().signal,
      progress: async () => {},
    });

    await session.prepare?.();

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0]?.[0]).toBe(url);
    expect(save).toHaveBeenCalledWith('dou', null, expect.any(Array));
  });
});
