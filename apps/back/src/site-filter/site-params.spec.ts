import { Logger } from '@nestjs/common';
import type { PrismaService } from '../common/database/prisma.service.js';
import { SiteFilterService } from './site-filter.service.js';
import type { CatalogFilter, CatalogOption } from './site-filter.types.js';
import { toSiteParams } from './site-params.js';

// Unit tests of change 261223-0913. Names come from
// openspec/changes/261223-0913-site-filter-requests/specs/site-filter/spec.md.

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
const [twoYears, threeYears] = exp.options as [CatalogOption, CatalogOption];

/** The service with a fake database: the active `djinni` catalog is `[exp]`. */
function setup() {
  const findFirst = vi.fn(async () => ({ version: 1, filters: [exp] }));
  const prisma = { siteFilterCatalog: { findFirst } };
  const errorSpy = vi
    .spyOn(Logger.prototype, 'error')
    .mockImplementation(() => {});
  const service = new SiteFilterService(prisma as unknown as PrismaService);
  return { service, findFirst, errorSpy };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Parameters of a site', () => {
  it('Stable filter gets the site key', () => {
    const renamed: CatalogFilter = {
      ...exp,
      param: 'experience',
      options: [{ ...twoYears, siteValue: '24' }, threeYears],
    };

    expect(
      toSiteParams([renamed], [{ name: 'exp_level', value: '2y' }]),
    ).toEqual([{ param: 'experience', value: '24' }]);
  });

  it('Retired option gives no parameter', () => {
    const filters = [
      { name: 'exp_level', value: '2y' },
      { name: 'exp_level', value: '3y' },
    ];
    const retired: CatalogFilter = {
      ...exp,
      options: [{ ...twoYears, retired: true }, threeYears],
    };

    expect(toSiteParams([retired], filters)).toEqual([
      { param: 'exp_level', value: '3y' },
    ]);
    // The same for a retired filter.
    expect(toSiteParams([{ ...exp, retired: true }], filters)).toEqual([]);
  });

  it('Unknown filter gives no parameter', async () => {
    const { service, errorSpy } = setup();

    const params = await service.paramsOf('djinni', [
      { name: 'city', value: 'kyiv' },
      { name: 'exp_level', value: '2y' },
    ]);

    expect(params).toEqual([{ param: 'exp_level', value: '2y' }]);
    expect(errorSpy).toHaveBeenCalledTimes(1);
    const line = JSON.stringify(errorSpy.mock.calls[0]);
    expect(line).toContain('djinni');
    expect(line).toContain('city');
  });

  it('Site query with no filters reads no catalog', async () => {
    const { service, findFirst } = setup();

    expect(await service.paramsOf('djinni', [])).toEqual([]);
    expect(findFirst).not.toHaveBeenCalled();
  });
});
