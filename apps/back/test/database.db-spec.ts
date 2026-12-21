import { PrismaService } from '../src/common/database/prisma.service.js';

// Database test of change 261217-1318. Names come from
// openspec/changes/261217-1318-database-access/specs/database/spec.md.
// DATABASE_URL points to the test database houndex_test.

let prisma: PrismaService;

beforeAll(() => {
  prisma = new PrismaService();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('Query through the client', () => {
  it('Simple query returns a row', async () => {
    const rows = await prisma.$queryRaw<{ one: number }[]>`SELECT 1 AS one`;

    expect(rows).toEqual([{ one: 1 }]);
  });
});

describe('Statement timeout', () => {
  it('Session has the statement timeout', async () => {
    const rows = await prisma.$queryRaw<
      { statement_timeout: string }[]
    >`SHOW statement_timeout`;

    expect(rows).toEqual([{ statement_timeout: '30s' }]);
  });
});

describe('Database locale', () => {
  it('Test database has the built-in locale', async () => {
    const rows = await prisma.$queryRaw<
      { provider: string; locale: string; encoding: string }[]
    >`SELECT datlocprovider::text AS provider, datlocale AS locale,
        pg_encoding_to_char(encoding) AS encoding
      FROM pg_database WHERE datname = current_database()`;

    expect(rows).toEqual([
      { provider: 'b', locale: 'C.UTF-8', encoding: 'UTF8' },
    ]);
  });
});
