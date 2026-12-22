import { z } from "zod";
import { MAX_SALARY_USD } from "@/features/search-requests/search-request";
import { paths } from "@/lib/routes";
import { VACANCY_STATUSES, type VacancyStatus } from "./vacancy";

// The filters of the feed in the address (openspec change 261222-0654, VF2).

export interface FeedFilters {
  status?: VacancyStatus;
  /** USD. */
  minSalary?: number;
  keyword?: string;
  page: number;
}

/** A whole number of digits only: `Number()` also reads `1e3` and ` 5`. */
function wholeNumber(max: number) {
  return z
    .string()
    .regex(/^\d{1,7}$/)
    .transform(Number)
    .pipe(z.number().min(1).max(max));
}

// A wrong value or a repeated parameter counts as no value, so a wrong link still shows a list.
const querySchema = z.object({
  status: z.enum(VACANCY_STATUSES).optional().catch(undefined),
  minSalary: wholeNumber(MAX_SALARY_USD).optional().catch(undefined),
  keyword: z.string().trim().min(1).max(60).optional().catch(undefined),
  page: wholeNumber(1000).catch(1),
});

/** Reads the filters from the query of the address. */
export function parseFeedFilters(
  query: Record<string, string | string[] | undefined>,
): FeedFilters {
  return querySchema.parse(query);
}

/** The address of the feed with the filters. It has no empty value and no `page=1`. */
export function feedPath({
  status,
  minSalary,
  keyword,
  page,
}: Partial<FeedFilters>): string {
  const query = new URLSearchParams();
  if (status) query.set("status", status);
  if (minSalary) query.set("minSalary", String(minSalary));
  if (keyword) query.set("keyword", keyword);
  if (page && page > 1) query.set("page", String(page));
  return query.size > 0 ? `${paths.vacancies}?${query}` : paths.vacancies;
}
