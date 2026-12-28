import type { Prisma } from '../src/generated/prisma/client.js';
import { PrismaService } from '../src/common/database/prisma.service.js';
import { IngestService } from '../src/vacancy/ingest.service.js';
import { draftA } from '../src/vacancy/test-utils.js';
import { freshPostingSql, isFreshPosting } from '../src/vacancy/freshness.js';

// Database test of change 261217-1358. Names come from
// openspec/changes/261217-1358-freshness-maintenance/specs/vacancy-freshness/spec.md.

const NOW = new Date('2026-12-17T10:00:00Z');

/** The rows of design.md §2: `published_at`, `site_updated_at`. f1 and f2 are fresh. */
const ROWS: [string, Date, Date | null][] = [
  ['f1', new Date('2026-12-10'), null],
  ['f2', new Date('2026-11-20'), new Date('2026-12-14')],
  ['f3', new Date('2026-12-02'), null],
  ['f4', new Date('2026-12-10'), new Date('2026-12-01')],
];

let prisma: PrismaService;

beforeAll(() => {
  prisma = new PrismaService();
});

beforeEach(async () => {
  await prisma.$executeRaw`TRUNCATE posting_match, vacancy_posting, vacancy, site_query RESTART IDENTITY CASCADE`;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('Fresh posting', () => {
  it('SQL condition selects the same postings', async () => {
    await new IngestService(prisma).save(
      'dou',
      null,
      ROWS.map(([externalId, publishedAt, updatedAt]) =>
        draftA({
          externalId,
          title: `Vacancy ${externalId}`,
          publishedAt,
          updatedAt,
        }),
      ),
    );
    const where: Prisma.Sql = freshPostingSql(NOW);

    const rows = await prisma.$queryRaw<{ externalId: string }[]>`
      SELECT external_id AS "externalId" FROM vacancy_posting
      WHERE ${where}
      ORDER BY external_id`;

    expect(rows.map((row) => row.externalId)).toEqual(['f1', 'f2']);
    const postings = await prisma.vacancyPosting.findMany({
      orderBy: { externalId: 'asc' },
    });
    expect(postings).toHaveLength(4);
    expect(
      postings
        .filter((posting) => isFreshPosting(posting, NOW))
        .map((posting) => posting.externalId),
    ).toEqual(['f1', 'f2']);
  });
});

describe('Freshness index', () => {
  it('Index exists after the migration', async () => {
    const rows = await prisma.$queryRaw<{ indexdef: string }[]>`
      SELECT indexdef FROM pg_indexes
      WHERE tablename = 'vacancy_posting' AND indexname = 'vacancy_posting_fresh_idx'`;

    expect(rows).toHaveLength(1);
    expect(rows[0].indexdef).toContain(
      'COALESCE(site_updated_at, published_at)',
    );
  });
});
