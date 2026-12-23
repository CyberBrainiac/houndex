import { PrismaService } from '../src/common/database/prisma.service.js';
import { seedSiteQueries } from '../src/site-query/site-query.seed.js';
import { SiteQueryService } from '../src/site-query/site-query.service.js';
import type { SiteQueryDraft } from '../src/site-query/site-query.types.js';

// Database test of the changes 261217-1324 and 261223-0914. Names come from
// openspec/specs/site-query/spec.md.

const draft: SiteQueryDraft = {
  site: 'dou',
  keyword: '  Node.JS ',
  filters: [{ name: 'Exp', value: '1-3' }],
};
const normal: SiteQueryDraft = {
  site: 'dou',
  keyword: 'node.js',
  filters: [{ name: 'exp', value: '1-3' }],
};

let prisma: PrismaService;
let service: SiteQueryService;

beforeAll(() => {
  prisma = new PrismaService();
  service = new SiteQueryService(prisma);
});

beforeEach(async () => {
  // The IDs start at 1 again. CASCADE also empties the tables that point to these tables.
  await prisma.$executeRaw`TRUNCATE site_query, app_user RESTART IDENTITY CASCADE`;
});

afterAll(async () => {
  await prisma.$disconnect();
});

/** Adds a row with these fields, as the scenarios give them. */
async function addRow(
  site: SiteQueryDraft['site'],
  keyword: string,
  pinned: boolean,
): Promise<number> {
  const { siteQuery } = await service.findOrCreate({
    site,
    keyword,
    filters: [],
  });
  if (pinned) {
    await prisma.siteQuery.update({
      where: { id: siteQuery.id },
      data: { pinned: true },
    });
  }
  return siteQuery.id;
}

describe('One row for equal site queries', () => {
  it('Second call gives the same row', async () => {
    const first = await service.findOrCreate(draft);

    const second = await service.findOrCreate(normal);

    expect(first.created).toBe(true);
    expect(second).toEqual({ siteQuery: first.siteQuery, created: false });
    expect(await prisma.siteQuery.count()).toBe(1);
  });

  it('Parallel calls make one row', async () => {
    const results = await Promise.all(
      Array.from({ length: 5 }, () => service.findOrCreate(draft)),
    );

    const ids = new Set(results.map((r) => r.siteQuery.id));
    expect(ids.size).toBe(1);
    expect(results.filter((r) => r.created)).toHaveLength(1);
    expect(await prisma.siteQuery.count()).toBe(1);
  });
});

describe('Active site queries', () => {
  it('Only pinned site queries are active', async () => {
    const row1 = await addRow('dou', 'one', true);
    await addRow('dou', 'two', false);
    const row3 = await addRow('dou', 'three', true);

    const result = await service.listActive('dou');

    expect(result.map((q) => q.id)).toEqual([row1, row3]);
  });

  it('Other sites are not listed', async () => {
    await addRow('dou', 'one', true);
    const row2 = await addRow('djinni', 'two', true);

    const result = await service.listActive('djinni');

    expect(result.map((q) => q.id)).toEqual([row2]);
  });

  it('Linked site query is active', async () => {
    const row1 = await addRow('dou', 'one', false);
    const row2 = await addRow('dou', 'two', false);
    await prisma.user.create({
      data: {
        email: 'a@example.com',
        name: 'Ada',
        searchRequests: {
          create: {
            keywords: ['one'],
            links: {
              create: [
                { siteQueryId: row1 },
                // An ended link of the same site query does not stop it.
                { siteQueryId: row1, endedAt: new Date() },
                { siteQueryId: row2, endedAt: new Date() },
              ],
            },
          },
        },
      },
    });

    const result = await service.listActive('dou');

    expect(result.map((q) => q.id)).toEqual([row1]);
    expect(await service.findActive('dou', row1)).not.toBeNull();
    expect(await service.findActive('dou', row2)).toBeNull();
  });
});

describe('Pinned test site queries', () => {
  it('Seed pins the test site queries', async () => {
    await seedSiteQueries(service);
    const firstRun = await prisma.siteQuery.findMany({
      orderBy: { id: 'asc' },
    });

    await seedSiteQueries(service);

    const rows = await prisma.siteQuery.findMany({ orderBy: { id: 'asc' } });
    expect(rows).toHaveLength(9);
    expect(rows).toEqual(firstRun);
    expect(rows.every((row) => row.pinned)).toBe(true);
    for (const site of ['djinni', 'dou', 'happymonday'] as const) {
      const keywords = rows
        .filter((row) => row.site === site)
        .map((row) => row.keyword)
        .sort();
      expect(keywords).toEqual(['node.js', 'qa', 'react']);
    }
  });
});
