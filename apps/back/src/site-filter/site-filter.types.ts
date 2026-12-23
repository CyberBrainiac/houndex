// The JSON of a site filter catalog (openspec change 261223-0912, SF3, design.md §3).

/** One option of a filter, for example "2 years". */
export interface CatalogOption {
  /** The stable name of the option: it never changes. */
  value: string;
  /** The text in the form. */
  label: string;
  /** The value that the site reads. An empty text is correct for a flag. */
  siteValue: string;
  /** The site does not have the option now (SF6). */
  retired?: boolean;
}

/** One filter of a site, for example "Experience". */
export interface CatalogFilter {
  /** The stable name of the filter: it never changes. */
  name: string;
  /** The text in the form. */
  label: string;
  /** The query parameter of the site. */
  param: string;
  /** The customer can choose more than one option. The scraper repeats the parameter. */
  multiple: boolean;
  options: CatalogOption[];
  /** The site does not have the filter now (SF6). */
  retired?: boolean;
}
