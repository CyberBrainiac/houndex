import type { PrismaService } from '../common/database/prisma.service.js';
import type { SiteId } from '../site-query/site-query.types.js';

// The first versions of the site filter catalog (openspec change 261223-0912, SF10,
// design.md §5). The search pages of the sites had these filters on 2026-12-23. A later change
// of a site goes to `POST /admin/site-filters/:site`, not to this file.

/** An option: the stable name, the label, and the value of the site when it is different. */
type OptionRow = readonly [value: string, label: string, siteValue?: string];

function firstFilter(
  name: string,
  label: string,
  param: string,
  multiple: boolean,
  rows: readonly OptionRow[],
) {
  const options = rows.map(([value, optionLabel, siteValue = value]) => ({
    value,
    label: optionLabel,
    siteValue,
  }));
  return { name, label, param, multiple, options };
}

/** `1y` to `9y`. */
const YEARS: readonly OptionRow[] = Array.from({ length: 9 }, (_, i) => [
  `${i + 1}y`,
  i === 0 ? '1 year' : `${i + 1} years`,
]);

const FIRST_CATALOGS: ReadonlyMap<
  SiteId,
  readonly ReturnType<typeof firstFilter>[]
> = new Map([
  [
    'djinni',
    [
      firstFilter('exp_level', 'Experience', 'exp_level', true, [
        ['no_exp', 'No experience'],
        ...YEARS,
        ['10y', '10 years or more'],
      ]),
      firstFilter('english_level', 'English', 'english_level', true, [
        ['no_english', 'No English'],
        ['basic', 'Beginner/Elementary'],
        ['pre', 'Pre-Intermediate'],
        ['intermediate', 'Intermediate'],
        ['upper', 'Upper-Intermediate'],
        ['fluent', 'Advanced/Fluent'],
        ['proficient', 'Proficient'],
        ['native', 'Native Speaker'],
      ]),
      firstFilter('work_format', 'Work format', 'format', true, [
        ['remote', 'Remote'],
        ['hybrid', 'Hybrid'],
        ['office', 'Office'],
      ]),
      firstFilter('employment', 'Employment', 'employment', true, [
        ['fulltime', 'Full-time'],
        ['parttime', 'Part-time'],
      ]),
    ],
  ],
  [
    'dou',
    [
      // DOU reads only the last value of a repeated parameter.
      firstFilter('exp', 'Experience', 'exp', false, [
        ['0-1', 'Less than 1 year'],
        ['1-3', '1–3 years'],
        ['3-5', '3–5 years'],
        ['5plus', '5 years or more'],
      ]),
      firstFilter('remote', 'Remote', 'remote', false, [
        ['yes', 'Remote only', ''],
      ]),
      firstFilter('city', 'City', 'city', false, [
        ['kyiv', 'Kyiv', 'Київ'],
        ['lviv', 'Lviv', 'Львів'],
        ['dnipro', 'Dnipro', 'Дніпро'],
        ['kharkiv', 'Kharkiv', 'Харків'],
        ['odesa', 'Odesa', 'Одеса'],
      ]),
    ],
  ],
]);

/**
 * Writes the version 1 for each site that has no version. A second run changes no row.
 * Returns the number of the new rows.
 */
export async function seedSiteFilterCatalogs(
  prisma: PrismaService,
): Promise<number> {
  const { count } = await prisma.siteFilterCatalog.createMany({
    data: [...FIRST_CATALOGS].map(([site, filters]) => ({
      site,
      version: 1,
      filters: [...filters],
      note: 'First version',
    })),
    // A version is never deleted, so a site with a version has the version 1.
    skipDuplicates: true,
  });
  return count;
}
