import type { SalaryCurrency } from "@repo/shared";

// The vacancy of the feed and its texts (openspec change 261222-0654, VF9, design.md §2, §3).

/**
 * The labels of the statuses, in the order of the hiring process (openspec change 261223-0746, HS1).
 * `new`: the customer did nothing yet.
 */
export const STATUS_LABELS = {
  new: "New",
  viewed: "Viewed",
  applied: "Applied",
  hr_interview: "HR interview",
  test_task: "Test task",
  tech_interview: "Tech interview",
  c_level_interview: "C level interview",
  offer: "Offer",
  rejected: "Rejected",
  not_interested: "Not interested",
} as const;

export type VacancyStatus = keyof typeof STATUS_LABELS;

export const VACANCY_STATUSES = Object.keys(
  STATUS_LABELS,
) as readonly VacancyStatus[];

/** The statuses that a customer can choose (openspec change 261222-0655, VP4). */
export type ChosenStatus = Exclude<VacancyStatus, "new">;

export const CHOSEN_STATUSES = VACANCY_STATUSES.filter(
  (status): status is ChosenStatus => status !== "new",
);

/**
 * The statuses of an application. The latest hiring stage needs the attention of the customer first
 * (openspec change 261223-0746, HS3, HS4).
 */
export const APPLICATION_STATUSES: readonly VacancyStatus[] = [
  "offer",
  "c_level_interview",
  "tech_interview",
  "test_task",
  "hr_interview",
  "applied",
  "rejected",
];

export const SITE_NAMES = {
  djinni: "Djinni",
  dou: "DOU",
  happymonday: "Happy Monday",
} as const;

export type VacancySite = keyof typeof SITE_NAMES;

export interface VacancySource {
  site: VacancySite;
  url: string;
}

export interface VacancySalary {
  min: number | null;
  max: number | null;
  currency: SalaryCurrency;
}

export interface Vacancy {
  id: number;
  title: string;
  /** `null`: an anonymous vacancy. */
  companyName: string | null;
  salary: VacancySalary | null;
  cities: string[];
  remote: boolean | null;
  /** The keywords that found the vacancy. */
  keywords: string[];
  /** One or more. */
  sources: VacancySource[];
  /** ISO text in UTC. */
  publishedAt: string;
  lastCheckedAt: string;
  closed: boolean;
  status: VacancyStatus;
}

export interface VacancyDetailsData extends Vacancy {
  /** Plain text of a site (openspec change 261222-0655, VP2). */
  description: string;
  hrEmail: string | null;
}

/** `2000–3000 USD`, `from 3000 USD`, `up to 3000 USD` or `1500 EUR`. */
export function salaryText(salary: VacancySalary | null): string {
  if (!salary) return "Salary not shown";
  const { min, max, currency } = salary;
  if (min !== null && max !== null) {
    return min === max ? `${min} ${currency}` : `${min}–${max} ${currency}`;
  }
  if (min !== null) return `from ${min} ${currency}`;
  if (max !== null) return `up to ${max} ${currency}`;
  return "Salary not shown";
}

/** `Kyiv, Lviv, remote`. */
export function placeText({
  cities,
  remote,
}: Pick<Vacancy, "cities" | "remote">): string {
  const places = remote ? [...cities, "remote"] : cities;
  return places.join(", ") || "Place not shown";
}
