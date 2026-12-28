// The data of GET /site-filters (openspec change 261223-0912, design.md §6).

/** One option of a filter, for example `{ value: '2y', label: '2 years' }`. */
export interface SiteFilterOption {
  value: string;
  label: string;
}

/** One filter of a site. */
export interface SiteFilterInfo {
  name: string;
  label: string;
  /** True: the customer can choose more than one option. */
  multiple: boolean;
  options: SiteFilterOption[];
}

/** The filters of one site for the form of a search request. */
export interface SiteFilterGroup {
  /** A site of the scraper, for example `dou`. */
  site: string;
  /** 0: the site has no catalog. */
  version: number;
  filters: SiteFilterInfo[];
}
