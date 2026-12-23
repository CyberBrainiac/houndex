import { Logger } from '@nestjs/common';
import { PrismaService } from '../src/common/database/prisma.service.js';
import type { SiteId } from '../src/site-query/site-query.types.js';
import {
  deleteSiteCommand,
  deleteSiteData,
} from '../src/vacancy/delete-site-data.js';

// Database test of change 261217-1343 (DO11). Names come from
// openspec/specs/dou-adapter/spec.md (also change 261223-0916, VS7).
// Vacancies: 1 with the dou posting `d1`, 2 with the happymonday posting `h1`, 3 with the dou
// posting `d2` and the happymonday posting `h2`. Site queries: 1 dou, 2 happymonday.

const NOW = new Date('2026-12-17T10:00:00Z');
const USER_A = '01900000-0000-7000-8000-00000000000a';

let prisma: PrismaService;

beforeAll(() => {
  prisma = new PrismaService();
});

beforeEach(async () => {
  // The IDs start at 1 again. CASCADE also empties the tables that point to these tables.
  await prisma.$executeRaw`TRUNCATE app_user, posting_match, vacancy_posting, vacancy, site_query, scrape_snapshot RESTART IDENTITY CASCADE`;
  await addSiteQuery('dou');
  await addSiteQuery('happymonday');
  for (let i = 0; i < 3; i++) {
    await prisma.vacancy.create({
      data: { lastSeenAt: NOW, dedupKey: `legacy:${i + 1}` },
    });
  }
  await addPosting('dou', 'd1', 1);
  await addPosting('happymonday', 'h1', 2);
  await addPosting('dou', 'd2', 3);
  await addPosting('happymonday', 'h2', 3);
  await addSnapshot('dou');
  await addSnapshot('happymonday');
  vi.spyOn(Logger, 'log').mockImplementation(() => {});
  vi.spyOn(Logger, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await prisma.$disconnect();
});

/** Adds a pinned site query with the keyword `node.js`. The hash only has to be unique. */
async function addSiteQuery(site: SiteId): Promise<void> {
  const count = await prisma.siteQuery.count();
  await prisma.siteQuery.create({
    data: {
      site,
      keyword: 'node.js',
      hash: String(count + 1).padStart(64, '0'),
      pinned: true,
    },
  });
}

/** Adds a posting of the site in the vacancy, and its match with the site query of the site. */
async function addPosting(
  site: SiteId,
  externalId: string,
  vacancyId: number,
): Promise<void> {
  const posting = await prisma.vacancyPosting.create({
    data: {
      site,
      externalId,
      vacancyId,
      url: `https://${site}.example/${externalId}`,
      title: `Developer ${externalId}`,
      description: 'Text',
      raw: { id: externalId },
      contentHash: '0'.repeat(64),
      publishedAt: NOW,
      firstSeenAt: NOW,
      lastSeenAt: NOW,
      contentChangedAt: NOW,
    },
  });
  await prisma.postingMatch.create({
    data: { siteQueryId: site === 'dou' ? 1 : 2, postingId: posting.id },
  });
}

/** Adds a block snapshot of the site, with no run. */
async function addSnapshot(site: SiteId): Promise<void> {
  await prisma.scrapeSnapshot.create({
    data: {
      site,
      url: `https://${site}.example/list`,
      status: 403,
      headers: {},
      body: Buffer.from('gzip'),
      errorKind: 'block',
    },
  });
}

/** The external IDs of the postings that are left, in order. */
async function postingsLeft(): Promise<string[]> {
  const rows = await prisma.vacancyPosting.findMany({
    orderBy: { externalId: 'asc' },
  });
  return rows.map((row) => row.externalId);
}

describe('Deletion of the data of a site', () => {
  it('DOU data is deleted', async () => {
    const counts = await deleteSiteData(prisma, 'dou');

    expect(counts).toEqual({
      matches: 2,
      postings: 2,
      vacancies: 1,
      snapshots: 1,
    });
    expect(await postingsLeft()).toEqual(['h1', 'h2']);
    const matches = await prisma.postingMatch.findMany({
      include: { posting: true },
    });
    expect(matches.map((match) => match.posting.externalId).sort()).toEqual([
      'h1',
      'h2',
    ]);
    const vacancies = await prisma.vacancy.findMany({ orderBy: { id: 'asc' } });
    expect(vacancies.map((vacancy) => vacancy.id)).toEqual([2, 3]);
    const snapshots = await prisma.scrapeSnapshot.findMany();
    expect(snapshots.map((snapshot) => snapshot.site)).toEqual(['happymonday']);
    // The site queries stay: the search requests of the users own them.
    expect(await prisma.siteQuery.count()).toBe(2);
  });

  it('Status does not block the deletion', async () => {
    await prisma.user.create({
      data: { id: USER_A, email: 'a@example.com', name: 'Ada' },
    });
    await prisma.userVacancy.createMany({
      data: [1, 3].map((vacancyId) => ({
        userId: USER_A,
        vacancyId,
        status: 'applied' as const,
      })),
    });

    await deleteSiteData(prisma, 'dou');

    const statuses = await prisma.userVacancy.findMany();
    expect(statuses.map((row) => row.vacancyId)).toEqual([3]);
  });

  it('Unknown site is refused', async () => {
    const code = await deleteSiteCommand(['work'], prisma);

    expect(code).toBe(1);
    expect(await postingsLeft()).toEqual(['d1', 'd2', 'h1', 'h2']);
    expect(await prisma.postingMatch.count()).toBe(4);
    expect(await prisma.vacancy.count()).toBe(3);
    expect(await prisma.scrapeSnapshot.count()).toBe(2);
  });
});
