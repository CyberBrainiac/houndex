import type { SiteFilter } from '../site-query/site-query.types.js';
import type { CatalogFilter, CatalogOption } from './site-filter.types.js';

// The stable filters as the parameters of the site (openspec change 261223-0913, FR1, FR2).

/** One query parameter of the site, for example `{ param: 'exp_level', value: '2y' }`. */
export interface SiteParam {
  readonly param: string;
  /** An empty text is correct for a flag. */
  readonly value: string;
}

/** The catalog items of a stable filter, or `undefined` when the catalog does not have it. */
export function findCatalogOption(
  catalog: readonly CatalogFilter[],
  { name, value }: SiteFilter,
): { filter: CatalogFilter; option: CatalogOption } | undefined {
  const filter = catalog.find((item) => item.name === name);
  const option = filter?.options.find((item) => item.value === value);
  return filter && option && { filter, option };
}

/**
 * The parameter of each filter, in the order of the filters. A retired item and an item that
 * the catalog does not have give no parameter, so the search becomes wider (FR2).
 */
export function toSiteParams(
  catalog: readonly CatalogFilter[],
  filters: readonly SiteFilter[],
): SiteParam[] {
  return filters.flatMap((item) => {
    const found = findCatalogOption(catalog, item);
    if (!found || found.filter.retired || found.option.retired) return [];
    return [{ param: found.filter.param, value: found.option.siteValue }];
  });
}
