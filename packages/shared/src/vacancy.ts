import type { SalaryCurrency } from './utils/salary.js';
import type { VacancyStatus } from './vacancy-status.js';

// The vacancies of a customer: GET /vacancies, GET /vacancies/:id and GET /applications
// (openspec change 261223-0917, VA9, design.md §2).

/** The page of the vacancy on one site. */
export interface VacancySource {
  /** A site of the scraper, for example `dou`. */
  site: string;
  url: string;
}

/** One of `min` and `max` is a number. */
export interface VacancySalary {
  min: number | null;
  max: number | null;
  currency: SalaryCurrency;
  period: 'month' | 'year' | 'hour';
}

/** A vacancy in a list. The fields of the text come from its main posting. */
export interface Vacancy {
  id: number;
  title: string;
  /** `null` for an anonymous vacancy. */
  companyName: string | null;
  salary: VacancySalary | null;
  cities: string[];
  remote: boolean | null;
  /** The keywords of the customer that found it, in lower case. */
  keywords: string[];
  /** One for each site, the main posting first. */
  sources: VacancySource[];
  /** ISO 8601 in UTC. */
  publishedAt: string;
  /** The last time that the scraper saw it. ISO 8601 in UTC. */
  lastCheckedAt: string;
  /** True when no site shows it now. */
  closed: boolean;
  status: VacancyStatus;
}

/** A search of the customer that found the vacancy. */
export interface VacancyFoundBy {
  searchRequestId: number;
  site: string;
  keyword: string;
  /** The stable names of `GET /site-filters`. */
  filters: { name: string; value: string }[];
  /** ISO 8601 in UTC. */
  foundAt: string;
  /** False: the search request does not use this keyword and these filters now. */
  active: boolean;
}

/** All data of one vacancy. */
export interface VacancyDetails extends Vacancy {
  /** Plain text. */
  description: string;
  hrEmail: string | null;
  foundBy: VacancyFoundBy[];
}

/** One page of a list. `total` counts all pages. */
export interface VacancyPage {
  items: Vacancy[];
  total: number;
}
