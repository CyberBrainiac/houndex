import type {
  ChosenStatus,
  Vacancy,
  VacancyDetails,
  VacancyPage,
} from "@repo/shared";
import { api } from "@/lib/api";
import type { FeedFilters } from "./feed-filters";

// The data functions of the vacancies (openspec changes 261222-0654, VF4-VF6; 261223-1515, RA1).
// The back app selects and sorts the vacancies.

interface ReadOptions {
  signal?: AbortSignal;
}

export interface VacancyQuery extends Omit<FeedFilters, "page"> {
  take: number;
  skip: number;
}

/** One page of the vacancies that fit one or more search requests and the filters. */
export function listVacancies(
  query: VacancyQuery,
  { signal }: ReadOptions = {},
): Promise<VacancyPage> {
  return api.get("/vacancies", { query: { ...query }, signal });
}

/** All data of one vacancy, also when it is closed or hidden (openspec change 261222-0655, VP7). */
export function getVacancy(
  id: number,
  { signal }: ReadOptions = {},
): Promise<VacancyDetails> {
  return api.get(`/vacancies/${id}`, { signal });
}

export function setVacancyStatus(
  id: number,
  status: ChosenStatus,
): Promise<void> {
  return api.put(`/vacancies/${id}/status`, { status });
}

/** The most items of one page of the back app. */
const MAX_TAKE = 100;

/**
 * All applications of the customer. The page groups them by status, so it needs each page of the
 * list (openspec change 261223-1515, RA4).
 */
export async function listApplications({ signal }: ReadOptions = {}): Promise<
  Vacancy[]
> {
  const applications: Vacancy[] = [];
  for (;;) {
    const { items, total } = await api.get<VacancyPage>("/applications", {
      query: { take: MAX_TAKE, skip: applications.length },
      signal,
    });
    applications.push(...items);
    // An empty page: another tab changed the statuses during the load.
    if (items.length === 0 || applications.length >= total) return applications;
  }
}
