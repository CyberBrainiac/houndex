import type { SiteId } from '../site-query/site-query.types.js';
import type { CatalogFilter } from './site-filter.types.js';

// The rules between the items of a site filter catalog (openspec change 261223-0912, SF5,
// design.md §4 rules 6–10). The DTO classes check each field.

/** The query parameters that the adapter of the site sends itself (rule 8). */
const ADAPTER_PARAMS: Readonly<Record<SiteId, readonly string[]>> = {
  djinni: ['all_keywords', 'search_type', 'page'],
  dou: ['search'],
  happymonday: [],
};

/** The sites with a feed and a local match: they have no filters (rule 10). */
const FEED_SITES: readonly SiteId[] = ['happymonday'];

/** The values that the list has more than one time. */
function repeated(values: readonly string[]): string[] {
  return [...new Set(values.filter((value, i) => values.indexOf(value) !== i))];
}

/**
 * Checks the filters of a new version against the last version. Gives one text for each
 * problem, with the name of the filter. No problem: an empty list.
 */
export function checkCatalogRules(
  site: SiteId,
  last: readonly CatalogFilter[],
  next: readonly CatalogFilter[],
): string[] {
  if (FEED_SITES.includes(site)) {
    return next.length > 0
      ? [`${site} is a feed with no search, so it has no filters`]
      : [];
  }
  const problems = repeated(next.map((filter) => filter.name)).map(
    (name) => `The filter ${name} is in the list more than one time`,
  );
  const inUse = next.filter((filter) => !filter.retired);
  for (const param of repeated(inUse.map((filter) => filter.param))) {
    problems.push(`More than one filter uses the param ${param}`);
  }
  for (const { name, param, options } of next) {
    for (const value of repeated(options.map((option) => option.value))) {
      problems.push(
        `The filter ${name} has the option ${value} more than one time`,
      );
    }
    if (ADAPTER_PARAMS[site].includes(param)) {
      problems.push(
        `The filter ${name} uses the param ${param}, which the scraper sends itself`,
      );
    }
  }
  return [...problems, ...missingItems(last, next)];
}

/** Each filter and each option of the last version stays in the new version (rule 9, SF6). */
function missingItems(
  last: readonly CatalogFilter[],
  next: readonly CatalogFilter[],
): string[] {
  const problems: string[] = [];
  for (const { name, options } of last) {
    const filter = next.find((item) => item.name === name);
    if (!filter) {
      problems.push(
        `The filter ${name} of the last version is missing: keep it with "retired": true`,
      );
      continue;
    }
    for (const { value } of options) {
      if (filter.options.some((option) => option.value === value)) continue;
      problems.push(
        `The option ${value} of the filter ${name} is missing: keep it with "retired": true`,
      );
    }
  }
  return problems;
}
