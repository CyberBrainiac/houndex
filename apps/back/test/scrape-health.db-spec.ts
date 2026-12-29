import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { PrismaService } from '../src/common/database/prisma.service.js';
import type { Prisma } from '../src/generated/prisma/client.js';
import { expectSafeError } from './helpers/expect-safe.js';
import { createTestApp } from './helpers/test-app.js';

// Database test (http) of change 261229-1510. Names come from
// openspec/specs/scrape-watch/spec.md. The requests have no session.

const NOW = new Date('2026-12-29T09:17:00Z');

let prisma: PrismaService;
let app: INestApplication<App>;

beforeAll(() => {
  prisma = new PrismaService();
});

beforeEach(async () => {
  await prisma.$executeRaw`TRUNCATE site_query, scrape_cycle, scrape_run RESTART IDENTITY CASCADE`;
  vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
  vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
  vi.stubEnv('SCRAPER_SITES', 'djinni,dou');
  app = await createTestApp();
});

afterEach(async () => {
  await app.close();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

afterAll(async () => {
  await prisma.$disconnect();
});

/** Makes a cycle that started at `slot`. */
async function makeCycle(id: number, slot: string): Promise<void> {
  const start = new Date(slot);
  await prisma.scrapeCycle.create({
    data: {
      id,
      slot: start,
      startedAt: start,
      deadlineAt: new Date(start.getTime() + 50 * 60_000),
    },
  });
}

/** Makes an ended cycle run of the site. */
async function makeRun(
  cycleId: number,
  site: 'djinni' | 'dou',
  status: 'done' | 'blocked' | 'failed',
  data: Partial<Prisma.ScrapeRunUncheckedCreateInput> = {},
): Promise<void> {
  await prisma.scrapeRun.create({
    data: {
      site,
      kind: 'cycle',
      cycleId,
      jobId: randomUUID(),
      status,
      finishedAt: NOW,
      ...data,
    },
  });
}

/** GET /health/scrape at `now`, with no session. */
function getHealth() {
  vi.setSystemTime(NOW);
  return request(app.getHttpServer()).get('/health/scrape');
}

describe('Health of the scheduled cycle', () => {
  it('Finished cycle is healthy (SEC-01.3)', async () => {
    await makeCycle(5, '2026-12-29T08:00:00Z');
    await makeRun(5, 'djinni', 'done');
    await makeRun(5, 'dou', 'blocked');

    const res = await getHealth();

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ status: 'ok' });
  });

  it('Missing cycle is not healthy', async () => {
    await makeCycle(4, '2026-12-28T16:00:00Z');
    await makeRun(4, 'djinni', 'done');
    await makeRun(4, 'dou', 'done');

    const res = await getHealth();

    expectSafeError(res, 503);
    expect(res.body.metadata.errorCode).toBe('SERVICE_UNAVAILABLE');
  });

  it('Site with only failed runs is not healthy', async () => {
    await makeCycle(5, '2026-12-29T08:00:00Z');
    await makeRun(5, 'djinni', 'done');
    await makeRun(5, 'dou', 'failed');

    expect((await getHealth()).status).toBe(503);
  });

  it('Retry makes the cycle healthy', async () => {
    await makeCycle(5, '2026-12-29T08:00:00Z');
    await makeRun(5, 'djinni', 'done');
    await makeRun(5, 'dou', 'failed');
    await makeRun(5, 'dou', 'done');

    expect((await getHealth()).status).toBe(200);
  });

  it('Answer has no details (SEC-05.5)', async () => {
    await makeCycle(5, '2026-12-29T08:00:00Z');
    await makeRun(5, 'djinni', 'done');
    await makeRun(5, 'dou', 'failed', {
      errorKind: 'network',
      errorMessage: 'reset by peer',
    });

    const res = await getHealth();

    expect(res.status).toBe(503);
    expect(res.text).not.toMatch(/dou|network|reset by peer/);
  });
});
