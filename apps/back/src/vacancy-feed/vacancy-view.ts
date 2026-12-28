import type {
  SalaryCurrency,
  Vacancy,
  VacancyDetails,
  VacancyFoundBy,
  VacancySalary,
} from '@repo/shared';
import type { Prisma } from '../generated/prisma/client.js';

// The database rows as the types of @repo/shared (openspec change 261223-0917, VA6, VA9). The
// lists of columns have no `raw`, `content_hash` or `dedup_key` (SEC-02.4).

/** The columns of a posting for a list. */
export const POSTING_COLUMNS = {
  id: true,
  site: true,
  url: true,
  title: true,
  companyName: true,
  salaryMin: true,
  salaryMax: true,
  salaryCurrency: true,
  salaryPeriod: true,
  cities: true,
  remote: true,
  status: true,
  publishedAt: true,
} satisfies Prisma.VacancyPostingSelect;

/** The columns of a posting for the page of the vacancy. */
export const DETAILS_COLUMNS = {
  ...POSTING_COLUMNS,
  description: true,
  hrEmail: true,
} satisfies Prisma.VacancyPostingSelect;

export type PostingRow = Prisma.VacancyPostingGetPayload<{
  select: typeof POSTING_COLUMNS;
}>;

export type DetailsPostingRow = Prisma.VacancyPostingGetPayload<{
  select: typeof DETAILS_COLUMNS;
}>;

/** A vacancy with its postings, and the status of the customer when there is one. */
export interface VacancyRow<Posting extends PostingRow = PostingRow> {
  readonly id: number;
  readonly lastSeenAt: Date;
  readonly postings: readonly Posting[];
  readonly statuses: readonly Pick<
    Prisma.UserVacancyGetPayload<object>,
    'status'
  >[];
}

function hasSalary({ salaryMin, salaryMax }: PostingRow): boolean {
  return salaryMin !== null || salaryMax !== null;
}

/** The postings with the main one first (VA6). pageSql() in feed-sql.ts has the same order. */
export function sortPostings<Posting extends PostingRow>(
  postings: readonly Posting[],
): Posting[] {
  return postings.toSorted(
    (a, b) =>
      Number(b.status === 'active') - Number(a.status === 'active') ||
      Number(hasSalary(b)) - Number(hasSalary(a)) ||
      b.publishedAt.getTime() - a.publishedAt.getTime() ||
      a.id - b.id,
  );
}

/** The ingest checked the currency and the period (posting-draft.ts). */
function toSalary(posting: PostingRow): VacancySalary | null {
  if (!hasSalary(posting)) return null;
  return {
    min: posting.salaryMin,
    max: posting.salaryMax,
    currency: posting.salaryCurrency as SalaryCurrency,
    period: posting.salaryPeriod as VacancySalary['period'],
  };
}

/** A vacancy of a list. Its main posting gives the text, the salary and the date. */
export function toVacancy(
  row: VacancyRow,
  foundBy: readonly VacancyFoundBy[],
): Vacancy {
  const postings = sortPostings(row.postings);
  const [main] = postings;
  // The ingest makes a vacancy with its first posting, and no code deletes the last one alone.
  if (!main) throw new Error(`Vacancy ${row.id} has no posting`);
  // The first posting of each site.
  const sources = new Map<string, string>();
  for (const { site, url } of postings) {
    if (!sources.has(site)) sources.set(site, url);
  }
  return {
    id: row.id,
    title: main.title,
    companyName: main.companyName,
    salary: toSalary(main),
    cities: main.cities,
    remote: main.remote,
    keywords: [...new Set(foundBy.map(({ keyword }) => keyword))].sort((a, b) =>
      a.localeCompare(b),
    ),
    sources: Array.from(sources, ([site, url]) => ({ site, url })),
    publishedAt: main.publishedAt.toISOString(),
    lastCheckedAt: row.lastSeenAt.toISOString(),
    closed: main.status !== 'active',
    status: row.statuses[0]?.status ?? 'new',
  };
}

/** All data of a vacancy. */
export function toVacancyDetails(
  row: VacancyRow<DetailsPostingRow>,
  foundBy: VacancyFoundBy[],
): VacancyDetails {
  const postings = sortPostings(row.postings);
  return {
    ...toVacancy(row, foundBy),
    description: postings[0]?.description ?? '',
    hrEmail: postings.find(({ hrEmail }) => hrEmail !== null)?.hrEmail ?? null,
    foundBy,
  };
}
