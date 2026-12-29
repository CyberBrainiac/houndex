import { readFileSync } from 'node:fs';
import { Logger } from '@nestjs/common';
import { PrismaService } from '../src/common/database/prisma.service.js';
import type { SiteQuery } from '../src/generated/prisma/client.js';
import { postingDraftSchema } from '../src/scrape/engine/posting-draft.js';
import { HappyMondayAdapter } from '../src/scrape/sites/happymonday/happymonday.adapter.js';
import type { SiteId } from '../src/site-query/site-query.types.js';
import { contentHash } from '../src/vacancy/content-hash.js';
import { IngestService } from '../src/vacancy/ingest.service.js';
import { draftA, feedDraft } from '../src/vacancy/test-utils.js';

// Database test of changes 261217-1337, 261217-1354 and 261229-1508. Names come from
// openspec/specs/vacancy-ingest/spec.md and openspec/specs/happymonday-adapter/spec.md.
// Site queries: 1 dou `node.js`, 2 dou `backend`, 3 happymonday `node.js`.

const NOW = new Date('2026-12-17T10:00:00Z');
const DAY_BEFORE = new Date('2026-12-16T10:00:00Z');
const NEW_SINCE = new Date('2026-12-17T08:00:00Z');

/** `djinniA` of change 261217-1354: the vacancy of `draftA` (`douA`) on Djinni. */
const djinniA = draftA({
  site: 'djinni',
  externalId: '100',
  url: 'https://djinni.co/jobs/100-senior-node-js-developer/',
  companyName: 'ТОВ «Acme»',
  title: 'Senior  Node.js developer',
  raw: { id: 100 },
});

let prisma: PrismaService;
let ingest: IngestService;

beforeAll(() => {
  prisma = new PrismaService();
  ingest = new IngestService(prisma);
});

beforeEach(async () => {
  // The IDs start at 1 again. CASCADE also empties the tables that point to site_query.
  await prisma.$executeRaw`TRUNCATE posting_match, vacancy_posting, vacancy, site_query RESTART IDENTITY CASCADE`;
  await addSiteQuery('dou', 'node.js');
  await addSiteQuery('dou', 'backend');
  await addSiteQuery('happymonday', 'node.js');
  vi.spyOn(Logger.prototype, 'debug').mockImplementation(() => {});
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

/** Adds a pinned site query. The hash only has to be unique. */
async function addSiteQuery(site: SiteId, keyword: string): Promise<SiteQuery> {
  const count = await prisma.siteQuery.count();
  return prisma.siteQuery.create({
    data: {
      site,
      keyword,
      hash: String(count + 1).padStart(64, '0'),
      pinned: true,
    },
  });
}

function siteQuery(id: number): Promise<SiteQuery> {
  return prisma.siteQuery.findUniqueOrThrow({ where: { id } });
}

/** The match rows as (site query, posting) pairs. */
async function matchRows() {
  return prisma.postingMatch.findMany({
    select: { siteQueryId: true, postingId: true },
    orderBy: [{ siteQueryId: 'asc' }, { postingId: 'asc' }],
  });
}

/** Saves happymonday feed drafts at `firstSeen`, then sets the clock to NOW again. */
async function seeFeed(
  firstSeen: string,
  ...drafts: ReturnType<typeof feedDraft>[]
) {
  vi.setSystemTime(new Date(firstSeen));
  await ingest.save('happymonday', null, drafts);
  vi.setSystemTime(NOW);
}

describe('New posting', () => {
  it('New draft makes a posting and a vacancy', async () => {
    const states = await ingest.save('dou', 1, [draftA()]);

    expect(states).toEqual(['new']);
    const postings = await prisma.vacancyPosting.findMany();
    expect(postings).toHaveLength(1);
    expect(postings[0]).toMatchObject({
      site: 'dou',
      externalId: 'a',
      status: 'active',
      title: 'Senior Node.js Developer',
      companyName: 'Acme',
      description: 'Text 1',
      cities: ['Київ'],
      contentHash: contentHash(draftA()),
      publishedAt: new Date('2026-12-15T09:00:00Z'),
      siteUpdatedAt: null,
      firstSeenAt: NOW,
      lastSeenAt: NOW,
      contentChangedAt: NOW,
      raw: { id: 'a' },
    });
    const vacancies = await prisma.vacancy.findMany();
    expect(vacancies).toHaveLength(1);
    expect(postings[0].vacancyId).toBe(vacancies[0].id);
    expect(vacancies[0].lastSeenAt).toEqual(NOW);
    expect(vacancies[0].dedupKey).toBe('named:acme|senior node.js developer');
    expect(await matchRows()).toEqual([
      { siteQueryId: 1, postingId: postings[0].id },
    ]);
  });
});

describe('Known posting', () => {
  it('Same draft is unchanged', async () => {
    vi.setSystemTime(DAY_BEFORE);
    await ingest.save('dou', 1, [draftA()]);
    vi.setSystemTime(NOW);

    const states = await ingest.save('dou', 1, [draftA()]);

    expect(states).toEqual(['unchanged']);
    const posting = await prisma.vacancyPosting.findFirstOrThrow({
      include: { vacancy: true },
    });
    expect(posting.lastSeenAt).toEqual(NOW);
    expect(posting.contentChangedAt).toEqual(DAY_BEFORE);
    expect(posting.vacancy.lastSeenAt).toEqual(NOW);
  });

  it('New date alone is unchanged', async () => {
    await ingest.save('dou', 1, [draftA()]);

    const states = await ingest.save('dou', 1, [
      draftA({ updatedAt: new Date('2026-12-17T08:00:00Z') }),
    ]);

    expect(states).toEqual(['unchanged']);
    const posting = await prisma.vacancyPosting.findFirstOrThrow();
    expect(posting.siteUpdatedAt).toEqual(new Date('2026-12-17T08:00:00Z'));
  });

  it('New text overwrites the posting', async () => {
    vi.setSystemTime(DAY_BEFORE);
    await ingest.save('dou', 1, [draftA()]);
    vi.setSystemTime(NOW);

    const states = await ingest.save('dou', 1, [
      draftA({ description: 'Text 2' }),
    ]);

    expect(states).toEqual(['changed']);
    const posting = await prisma.vacancyPosting.findFirstOrThrow();
    expect(posting.description).toBe('Text 2');
    expect(posting.contentChangedAt).toEqual(NOW);
    expect(posting.contentHash).toBe(
      contentHash(draftA({ description: 'Text 2' })),
    );
    expect(await prisma.vacancyPosting.count()).toBe(1);
    expect(await prisma.vacancy.count()).toBe(1);
  });

  it('Closed posting seen again is active', async () => {
    await ingest.save('dou', 1, [draftA()]);
    await prisma.vacancyPosting.updateMany({ data: { status: 'closed' } });

    const states = await ingest.save('dou', 1, [draftA()]);

    expect(states).toEqual(['changed']);
    const posting = await prisma.vacancyPosting.findFirstOrThrow();
    expect(posting.status).toBe('active');
  });
});

describe('Posting matches', () => {
  it('Two site queries find one posting', async () => {
    await ingest.save('dou', 1, [draftA()]);
    await ingest.save('dou', 2, [draftA()]);

    const postings = await prisma.vacancyPosting.findMany();
    expect(postings).toHaveLength(1);
    expect(await matchRows()).toEqual([
      { siteQueryId: 1, postingId: postings[0].id },
      { siteQueryId: 2, postingId: postings[0].id },
    ]);
  });

  it('Feed draft has no match', async () => {
    await ingest.save('happymonday', null, [
      feedDraft('100', 'Node.js Developer'),
    ]);

    expect(await prisma.vacancyPosting.count()).toBe(1);
    expect(await matchRows()).toEqual([]);
  });
});

describe('Postings that need a vacancy page', () => {
  it('Only unknown IDs need a page', async () => {
    await ingest.save('dou', 1, [draftA()]);

    const result = await ingest.needDetail('dou', ['a', 'b']);

    expect(result).toEqual(new Set(['b']));
  });
});

describe('Keyword match of a feed site', () => {
  it('Keyword in the title matches', async () => {
    await seeFeed(
      '2026-12-17T09:00:00Z',
      feedDraft('100', 'Node.js Developer (NestJS)'),
    );
    const query = await siteQuery(3);

    const result = await ingest.matchFeed('happymonday', query, NEW_SINCE);

    expect(result).toEqual({ found: 1, newCount: 1 });
    const posting = await prisma.vacancyPosting.findFirstOrThrow();
    expect(await matchRows()).toEqual([
      { siteQueryId: 3, postingId: posting.id },
    ]);
    // A second match finds the same posting and adds no row.
    expect(await ingest.matchFeed('happymonday', query, NEW_SINCE)).toEqual({
      found: 1,
      newCount: 1,
    });
    expect(await prisma.postingMatch.count()).toBe(1);
  });

  it('Keyword in a category matches', async () => {
    await seeFeed(
      '2026-12-10T09:00:00Z',
      feedDraft('100', 'Backend Engineer', {
        publishedAt: new Date('2026-12-10T08:00:00Z'),
        categories: ['node.js розробник'],
      }),
    );

    const result = await ingest.matchFeed(
      'happymonday',
      await siteQuery(3),
      NEW_SINCE,
    );

    expect(result).toEqual({ found: 1, newCount: 0 });
  });

  it('Part of a word does not match', async () => {
    await seeFeed(
      '2026-12-17T09:00:00Z',
      feedDraft('100', 'JavaScript Developer'),
    );
    const java = await addSiteQuery('happymonday', 'java');

    const result = await ingest.matchFeed('happymonday', java, NEW_SINCE);

    expect(result).toEqual({ found: 0, newCount: 0 });
  });

  it('Old or closed posting does not match', async () => {
    await seeFeed(
      '2026-12-17T09:00:00Z',
      feedDraft('100', 'Node.js Developer', {
        publishedAt: new Date('2026-11-20T09:00:00Z'),
      }),
      feedDraft('101', 'Node.js Developer'),
    );
    await prisma.vacancyPosting.updateMany({
      where: { externalId: '101' },
      data: { status: 'closed' },
    });

    const result = await ingest.matchFeed(
      'happymonday',
      await siteQuery(3),
      NEW_SINCE,
    );

    expect(result).toEqual({ found: 0, newCount: 0 });
    expect(await matchRows()).toEqual([]);
  });

  it('Special characters of a keyword are plain text', async () => {
    await seeFeed(
      '2026-12-10T09:00:00Z',
      feedDraft('100', 'C++ Developer', {
        publishedAt: new Date('2026-12-10T08:00:00Z'),
      }),
      feedDraft('101', 'C Developer', {
        publishedAt: new Date('2026-12-10T08:00:00Z'),
      }),
    );
    const cpp = await addSiteQuery('happymonday', 'c++');

    const result = await ingest.matchFeed('happymonday', cpp, NEW_SINCE);

    expect(result).toEqual({ found: 1, newCount: 0 });
    const posting = await prisma.vacancyPosting.findFirstOrThrow({
      where: { externalId: '100' },
    });
    expect(await matchRows()).toEqual([
      { siteQueryId: cpp.id, postingId: posting.id },
    ]);
  });
});

describe('Age of a Happy Monday vacancy', () => {
  it('Saved posting loses the update date', async () => {
    const page = JSON.parse(
      readFileSync(
        new URL(
          '../src/scrape/sites/happymonday/fixtures/page-1.json',
          import.meta.url,
        ),
        'utf8',
      ),
    ) as { data: object[] };
    const adapter = new HappyMondayAdapter();
    const oldJob = postingDraftSchema('happymonday.ua').parse(
      adapter.toPosting(
        adapter.cardSchema.parse({
          ...page.data[0],
          published_at: '2026-11-10T18:37:00+00:00',
        }),
      ),
    );
    const updatedAt = new Date('2026-12-16T13:16:35Z');
    await ingest.save('happymonday', null, [{ ...oldJob, updatedAt }]);
    const before = await prisma.vacancyPosting.findFirstOrThrow();
    expect(before.siteUpdatedAt).toEqual(updatedAt);
    const query = await addSiteQuery('happymonday', 'javascript');

    await ingest.save('happymonday', null, [oldJob]);

    const posting = await prisma.vacancyPosting.findFirstOrThrow();
    expect(posting.siteUpdatedAt).toBeNull();
    expect(await ingest.matchFeed('happymonday', query, NEW_SINCE)).toEqual({
      found: 0,
      newCount: 0,
    });
  });
});

describe('Same vacancy on two sites', () => {
  it('Djinni posting joins the DOU vacancy', async () => {
    vi.setSystemTime(DAY_BEFORE);
    await ingest.save('dou', 1, [draftA()]);
    vi.setSystemTime(NOW);

    const states = await ingest.save('djinni', null, [djinniA]);

    expect(states).toEqual(['new']);
    const postings = await prisma.vacancyPosting.findMany();
    expect(postings).toHaveLength(2);
    expect(postings[1].vacancyId).toBe(postings[0].vacancyId);
    const vacancies = await prisma.vacancy.findMany();
    expect(vacancies).toHaveLength(1);
    expect(vacancies[0].lastSeenAt).toEqual(NOW);
  });

  it('Old vacancy is not a candidate', async () => {
    vi.setSystemTime(new Date('2026-11-20T10:00:00Z'));
    await ingest.save('dou', 1, [draftA()]);
    vi.setSystemTime(NOW);

    await ingest.save('djinni', null, [djinniA]);

    const vacancies = await prisma.vacancy.findMany({ orderBy: { id: 'asc' } });
    expect(vacancies).toHaveLength(2);
    expect(vacancies[1].dedupKey).toBe(vacancies[0].dedupKey);
  });
});

describe('Anonymous vacancies of one site', () => {
  /** A draft with no company, the title `QA Engineer` and the date of the scenarios. */
  function anonymous(overrides: Parameters<typeof draftA>[0]) {
    return draftA({
      companyName: null,
      title: 'QA Engineer',
      publishedAt: new Date('2026-12-16T10:00:00Z'),
      ...overrides,
    });
  }

  it('Two anonymous vacancies on one site stay apart', async () => {
    const x = anonymous({ externalId: 'x' });
    const y = anonymous({ externalId: 'y' });

    await ingest.save('dou', 1, [x, y]);

    expect(await prisma.vacancy.count()).toBe(2);
  });

  it('Anonymous vacancy on two sites is one', async () => {
    await ingest.save('dou', 1, [anonymous({ externalId: 'x' })]);

    await ingest.save('djinni', null, [
      anonymous({
        site: 'djinni',
        externalId: '101',
        url: 'https://djinni.co/jobs/101-qa-engineer/',
        publishedAt: new Date('2026-12-16T12:00:00Z'),
      }),
    ]);

    const vacancies = await prisma.vacancy.findMany({
      include: { postings: true },
    });
    expect(vacancies).toHaveLength(1);
    expect(vacancies[0].postings).toHaveLength(2);
  });
});

describe('Parallel site jobs make one vacancy', () => {
  it('Two sites save the same vacancy at once', async () => {
    // Two database clients: each save runs on its own connection.
    const prismaA = new PrismaService();
    const prismaB = new PrismaService();
    try {
      await Promise.all([
        new IngestService(prismaA).save('dou', 1, [draftA()]),
        new IngestService(prismaB).save('djinni', null, [djinniA]),
      ]);
    } finally {
      await Promise.all([prismaA.$disconnect(), prismaB.$disconnect()]);
    }

    const vacancies = await prisma.vacancy.findMany();
    expect(vacancies).toHaveLength(1);
    const postings = await prisma.vacancyPosting.findMany();
    expect(postings).toHaveLength(2);
    expect(postings.map((posting) => posting.vacancyId)).toEqual([
      vacancies[0].id,
      vacancies[0].id,
    ]);
  });
});
