import type { SearchRequest } from "@/features/search-requests/search-request";
import { demoError } from "@/lib/demo/demo-error";
import { demoCall, type DemoStore } from "@/lib/demo/demo-store";
import type { FeedFilters } from "./feed-filters";
import type {
  ChosenStatus,
  Vacancy,
  VacancyDetailsData,
  VacancySalary,
  VacancyStatus,
} from "./vacancy";

// The data functions of the vacancies (openspec change 261222-0654, VF4-VF6).
// The back change replaces the bodies and does the filters in the database.

interface ReadOptions {
  signal?: AbortSignal;
}

export interface VacancyQuery extends Omit<FeedFilters, "page"> {
  take: number;
  skip: number;
}

/** Demo rates only. The back change decides the real source of the rates. */
const USD_RATE: Record<VacancySalary["currency"], number> = {
  USD: 1,
  EUR: 1.1,
  UAH: 0.024,
};

/** True when the highest amount of the salary is the minimum or more. No salary does not fit. */
function hasSalary({ salary }: Vacancy, minUsd: number): boolean {
  const amount = salary?.max ?? salary?.min;
  if (!salary || amount == null) return false;
  return amount * USD_RATE[salary.currency] >= minUsd;
}

function hasKeyword(vacancy: Vacancy, keyword: string): boolean {
  const text = keyword.toLowerCase();
  return vacancy.keywords.some((item) => item.toLowerCase() === text);
}

function fitsRequest(vacancy: Vacancy, request: SearchRequest): boolean {
  const title = vacancy.title.toLowerCase();
  return (
    request.keywords.some((keyword) => hasKeyword(vacancy, keyword)) &&
    !request.excludeWords.some((word) => title.includes(word.toLowerCase())) &&
    (request.minSalaryUsd === null || hasSalary(vacancy, request.minSalaryUsd))
  );
}

function newestFirst(a: Vacancy, b: Vacancy): number {
  return Date.parse(b.publishedAt) - Date.parse(a.publishedAt);
}

/** One page of the vacancies that fit one or more search requests and the filters. */
export function listVacancies(
  { status, minSalary, keyword, take, skip }: VacancyQuery,
  { signal }: ReadOptions = {},
): Promise<{ items: Vacancy[]; total: number }> {
  return demoCall(({ vacancies, searchRequests }) => {
    const found = vacancies
      .filter(
        (vacancy) =>
          !vacancy.closed &&
          (status
            ? vacancy.status === status
            : vacancy.status !== "not_interested") &&
          (minSalary === undefined || hasSalary(vacancy, minSalary)) &&
          (keyword === undefined || hasKeyword(vacancy, keyword)) &&
          searchRequests.some((request) => fitsRequest(vacancy, request)),
      )
      .sort(newestFirst);
    return { items: found.slice(skip, skip + take), total: found.length };
  }, signal);
}

function find({ vacancies }: DemoStore, id: number): VacancyDetailsData {
  const vacancy = vacancies.find((item) => item.id === id);
  if (!vacancy) {
    throw demoError("RESOURCE_NOT_FOUND", `Vacancy ${id} not found`);
  }
  return vacancy;
}

/** All data of one vacancy, also when it is closed or hidden (openspec change 261222-0655, VP7). */
export function getVacancy(
  id: number,
  { signal }: ReadOptions = {},
): Promise<VacancyDetailsData> {
  return demoCall((store) => find(store, id), signal);
}

export function setVacancyStatus(
  id: number,
  status: ChosenStatus,
): Promise<void> {
  return demoCall((store) => {
    find(store, id).status = status;
  });
}

const APPLICATION_STATUSES: readonly VacancyStatus[] = [
  "applied",
  "interview",
  "rejected",
];

/**
 * The applications of the customer. A closed vacancy and a vacancy that fits no search request
 * stay in the list (openspec change 261222-0656, AP1).
 */
export function listApplications({ signal }: ReadOptions = {}): Promise<
  Vacancy[]
> {
  return demoCall(
    ({ vacancies }) =>
      vacancies
        .filter(({ status }) => APPLICATION_STATUSES.includes(status))
        .sort(newestFirst),
    signal,
  );
}
