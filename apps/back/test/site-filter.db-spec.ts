import type { INestApplication } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import type { SiteFilterGroup } from '@repo/shared';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { SessionUser } from '../src/common/auth/session-user.js';
import type { SessionVerifier } from '../src/common/auth/session-verifier.js';
import { PrismaService } from '../src/common/database/prisma.service.js';
import { checkCatalogRules } from '../src/site-filter/site-filter-rules.js';
import { seedSiteFilterCatalogs } from '../src/site-filter/site-filter.seed.js';
import { SiteFilterService } from '../src/site-filter/site-filter.service.js';
import type { CatalogFilter } from '../src/site-filter/site-filter.types.js';
import type { SiteId } from '../src/site-query/site-query.types.js';
import { crossSite } from './helpers/cross-site.js';
import { expectSafeError } from './helpers/expect-safe.js';
import { createTestApp } from './helpers/test-app.js';

// Database test (http) of change 261223-0912. Names come from
// openspec/changes/261223-0912-site-filter-catalog/specs/site-filter/spec.md.
// The app runs on the test database with a mock SessionVerifier.

const USER_A: SessionUser = {
  id: '01900000-0000-7000-8000-00000000000a',
  roles: [],
};
const ADMIN: SessionUser = {
  id: '01900000-0000-7000-8000-0000000000ad',
  roles: ['admin'],
};
const DJINNI = '/admin/site-filters/djinni';

const exp: CatalogFilter = {
  name: 'exp_level',
  label: 'Experience',
  param: 'exp_level',
  multiple: true,
  options: [
    { value: '2y', label: '2 years', siteValue: '2y' },
    { value: '3y', label: '3 years', siteValue: '3y' },
  ],
};
/** `exp` with the new site key of the scenarios. */
const renamed: CatalogFilter = { ...exp, param: 'experience' };

let prisma: PrismaService;
let app: INestApplication<App>;
let service: SiteFilterService;
let errorLog: ReturnType<typeof vi.spyOn>;
/** The session user of the mock verifier. */
let user: SessionUser | null;
const verifier: SessionVerifier = { verify: async () => user };

beforeAll(async () => {
  prisma = new PrismaService();
  app = await createTestApp({ verifier });
  service = app.get(SiteFilterService);
});

beforeEach(async () => {
  await prisma.$executeRaw`TRUNCATE site_filter_catalog RESTART IDENTITY`;
  vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
  errorLog = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
  user = ADMIN;
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
});

/** Writes a row as the database can have it, with no check. */
async function addVersion(
  version: number,
  filters: object[] = [exp],
  site: SiteId = 'djinni',
): Promise<void> {
  await prisma.siteFilterCatalog.create({ data: { site, version, filters } });
}

/** POST of the filters as a new version of the site. */
function post(baseVersion: number, filters: object[], url = DJINNI) {
  return request(app.getHttpServer()).post(url).send({ baseVersion, filters });
}

describe('New version of a catalog', () => {
  it('Admin changes a site key', async () => {
    await addVersion(1);

    const res = await request(app.getHttpServer())
      .post(DJINNI)
      .send({ baseVersion: 1, note: 'New key', filters: [renamed] });

    expect(res.status).toBe(201);
    expect(res.body.data).toEqual({
      site: 'djinni',
      version: 2,
      filters: [renamed],
      note: 'New key',
      createdAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T.*Z$/),
    });
    const rows = await prisma.siteFilterCatalog.findMany({
      orderBy: { version: 'asc' },
    });
    expect(rows).toMatchObject([
      { version: 1, filters: [{ param: 'exp_level' }] },
      { version: 2, filters: [{ param: 'experience' }] },
    ]);
  });

  it('Old base version is refused', async () => {
    await addVersion(1);
    await addVersion(2);

    const res = await post(1, [exp]);

    expectSafeError(res, 409);
    expect(await prisma.siteFilterCatalog.count()).toBe(2);
  });

  it('Parallel changes make one version', async () => {
    await addVersion(1);

    const responses = await Promise.all([
      post(1, [renamed]),
      post(1, [renamed]),
    ]);

    expect(responses.map((res) => res.status)).toContain(201);
    expect(responses.map((res) => res.status)).toContain(409);
    expect(await prisma.siteFilterCatalog.count()).toBe(2);
  });

  it('Broken rule is refused', async () => {
    await addVersion(1);

    const res = await post(1, []);

    expectSafeError(res, 400);
    expect(res.body.metadata.errorCode).toBe('VALIDATION_FAILED');
    expect(res.body.message).toContain('exp_level');
    expect(await prisma.siteFilterCatalog.count()).toBe(1);
  });

  it('Wrong JSON is refused (SEC-02.1)', async () => {
    const responses = [
      await post(0, [{ ...exp, name: 'Exp Level' }]),
      await post(0, [{ ...exp, script: 'x' }]),
      await post(0, [exp], '/admin/site-filters/work'),
      // jsonb cannot store this character.
      await post(0, [{ ...exp, label: 'a\u0000b' }]),
      // A list in the list has no filter fields.
      await post(0, [[exp]]),
      await post(0, [{ ...exp, options: [] }]),
    ];

    for (const res of responses) expectSafeError(res, 400);
    expect(await prisma.siteFilterCatalog.count()).toBe(0);
  });

  it('Regular user cannot change a catalog (SEC-01.4)', async () => {
    user = USER_A;

    const res = await post(0, [exp]);

    expectSafeError(res, 403);
    expect(await prisma.siteFilterCatalog.count()).toBe(0);
  });

  it('Cross-site request cannot change a catalog (SEC-01.12)', async () => {
    const res = await crossSite(post(0, [exp]));

    expectSafeError(res, 403);
    expect(await prisma.siteFilterCatalog.count()).toBe(0);
  });
});

describe('Versions of a catalog', () => {
  it('Admin reads the versions', async () => {
    await addVersion(1);
    await addVersion(2, [renamed]);
    await addVersion(1, [], 'dou');

    const res = await request(app.getHttpServer()).get(`${DJINNI}?take=1`);

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      total: 2,
      items: [{ site: 'djinni', version: 2, filters: [renamed], note: null }],
    });
    expect(res.body.data.items).toHaveLength(1);
  });

  it('Regular user cannot read the versions (SEC-01.4)', async () => {
    user = USER_A;

    const res = await request(app.getHttpServer()).get(DJINNI);

    expectSafeError(res, 403);
  });
});

describe('Filters for a search request', () => {
  it('Customer reads the filters', async () => {
    const [twoYears, threeYears] = exp.options;
    await addVersion(1);
    await addVersion(2, [
      { ...exp, options: [{ ...twoYears, retired: true }, threeYears] },
      { ...exp, name: 'old', retired: true },
      // Each option is retired, so nothing is left to choose.
      {
        ...exp,
        name: 'empty',
        param: 'empty',
        options: [{ ...twoYears, retired: true }],
      },
    ]);
    user = USER_A;

    const res = await request(app.getHttpServer()).get('/site-filters');

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([
      {
        site: 'djinni',
        version: 2,
        filters: [
          {
            name: 'exp_level',
            label: 'Experience',
            multiple: true,
            options: [{ value: '3y', label: '3 years' }],
          },
        ],
      },
      { site: 'dou', version: 0, filters: [] },
      { site: 'happymonday', version: 0, filters: [] },
    ] satisfies SiteFilterGroup[]);
    expect(res.text).not.toContain('param');
    expect(res.text).not.toContain('siteValue');
  });

  it('Anonymous user reads no filters (SEC-01.3)', async () => {
    user = null;

    const res = await request(app.getHttpServer()).get('/site-filters');

    expectSafeError(res, 401);
  });
});

describe('Check at the read', () => {
  it('Row with a wrong shape is not used', async () => {
    await addVersion(1);
    await addVersion(2, [{ name: 'exp_level' }]);

    const catalog = await service.active('djinni');

    expect(catalog).toEqual({ site: 'djinni', version: 1, filters: [exp] });
    expect(errorLog).toHaveBeenCalledTimes(1);
    const line = JSON.stringify(errorLog.mock.calls[0]);
    expect(line).toContain('djinni');
    expect(line).toContain('2');

    // The admin can still save the next version: the number 2 is used.
    const res = await post(2, [renamed]);
    expect(res.status).toBe(201);
    expect((await service.active('djinni')).version).toBe(3);
  });
});

describe('First catalogs', () => {
  it('Seed runs two times', async () => {
    await seedSiteFilterCatalogs(prisma);
    await seedSiteFilterCatalogs(prisma);

    const rows = await prisma.siteFilterCatalog.findMany({
      orderBy: { id: 'asc' },
    });
    expect(rows).toMatchObject([
      { site: 'djinni', version: 1 },
      { site: 'dou', version: 1 },
    ]);
    // The first catalogs pass all rules.
    for (const site of ['djinni', 'dou'] as const) {
      const { version, filters } = await service.active(site);
      expect(version).toBe(1);
      expect(checkCatalogRules(site, [], filters)).toEqual([]);
    }
    expect(errorLog).not.toHaveBeenCalled();
  });

  it('Seed keeps a newer version', async () => {
    await addVersion(1);
    await addVersion(2, [renamed]);

    await seedSiteFilterCatalogs(prisma);

    const rows = await prisma.siteFilterCatalog.findMany({
      where: { site: 'djinni' },
      orderBy: { version: 'asc' },
    });
    expect(rows).toMatchObject([
      { version: 1, filters: [exp] },
      { version: 2, filters: [renamed] },
    ]);
  });
});
