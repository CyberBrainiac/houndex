import { randomUUID } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { PrismaService } from '../src/common/database/prisma.service.js';
import type { ScrapeCycle, ScrapeRun } from '../src/generated/prisma/client.js';
import { SnapshotService } from '../src/scrape/snapshot.service.js';
import { res } from '../src/scrape/test-utils.js';

// Database test of change 261217-1330. Names come from
// openspec/changes/261217-1330-scrape-errors/specs/scrape-errors/spec.md.
// R is a run of dou in the cycle C.

let prisma: PrismaService;
let snapshots: SnapshotService;
let cycle: ScrapeCycle;
let run: ScrapeRun;

beforeAll(() => {
  prisma = new PrismaService();
  snapshots = new SnapshotService(prisma);
});

beforeEach(async () => {
  await prisma.$executeRaw`TRUNCATE scrape_cycle, scrape_run, scrape_snapshot RESTART IDENTITY CASCADE`;
  cycle = await prisma.scrapeCycle.create({
    data: {
      slot: new Date('2026-12-17T08:00:00Z'),
      deadlineAt: new Date('2026-12-17T08:50:00Z'),
    },
  });
  run = await newRun();
});

afterAll(async () => {
  await prisma.$disconnect();
});

/** A new running cycle run of dou in the cycle C. */
function newRun(): Promise<ScrapeRun> {
  return prisma.scrapeRun.create({
    data: {
      site: 'dou',
      kind: 'cycle',
      cycleId: cycle.id,
      jobId: randomUUID(),
    },
  });
}

/** The 403 response of the scenarios. */
function blockedResponse() {
  return res(
    403,
    { 'set-cookie': 's=1', 'cf-mitigated': 'challenge' },
    '<html>blocked</html>',
    'https://jobs.dou.ua/vacancies/?search=node.js',
  );
}

describe('Snapshot of a bad response', () => {
  it('Block response is saved', async () => {
    const id = await snapshots.save(run, blockedResponse(), 'block');

    const rows = await prisma.scrapeSnapshot.findMany();
    expect(rows).toHaveLength(1);
    const row = rows[0];
    expect(row.id).toBe(id);
    expect(row).toMatchObject({
      runId: run.id,
      cycleId: cycle.id,
      site: 'dou',
      status: 403,
      errorKind: 'block',
      url: 'https://jobs.dou.ua/vacancies/?search=node.js',
    });
    expect(row.headers).not.toHaveProperty('set-cookie');
    expect(row.headers).toMatchObject({ 'cf-mitigated': 'challenge' });
    expect(gunzipSync(row.body).toString('utf8')).toBe('<html>blocked</html>');
  });

  it('Second snapshot of a cycle is not saved', async () => {
    const id = await snapshots.save(run, blockedResponse(), 'block');
    const nextRun = await newRun();

    const result = await snapshots.save(nextRun, blockedResponse(), 'block');

    expect(result).toBe(id);
    expect(await prisma.scrapeSnapshot.count()).toBe(1);
  });

  it('Network error is not saved', async () => {
    const result = await snapshots.save(run, blockedResponse(), 'network');

    expect(result).toBeNull();
    expect(await prisma.scrapeSnapshot.count()).toBe(0);
  });
});
