import {
  type ChosenStatus,
  type Vacancy,
  VACANCY_STATUSES,
  type VacancySalary,
  type VacancyStatus,
} from "@repo/shared";

// The texts of a vacancy (openspec changes 261222-0654, VF9, design.md §3; 261223-1515, RA2, RA5, RA6).

/** `new`: the customer did nothing yet. */
export const STATUS_LABELS: Record<VacancyStatus, string> = {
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
};

/** The statuses that a customer can choose (openspec change 261222-0655, VP4). */
export const CHOSEN_STATUSES = VACANCY_STATUSES.filter(
  (status): status is ChosenStatus => status !== "new",
);

/** A Map: the key is a text of the API. */
const SITE_NAMES: ReadonlyMap<string, string> = new Map([
  ["djinni", "Djinni"],
  ["dou", "DOU"],
  ["happymonday", "Happy Monday"],
]);

/** The name of a site. A new site of the scraper has no name here yet, so it shows its ID. */
export function siteName(site: string): string {
  return SITE_NAMES.get(site) ?? site;
}

/** Most vacancies show a salary for a month, so a month has no text. */
const PERIOD_TEXTS: Record<VacancySalary["period"], string> = {
  month: "",
  year: " per year",
  hour: " per hour",
};

/** `2000–3000 USD`, `from 3000 USD`, `up to 3000 USD` or `40 USD per hour`. */
export function salaryText(salary: VacancySalary | null): string {
  if (!salary) return "Salary not shown";
  const { min, max } = salary;
  const unit = `${salary.currency}${PERIOD_TEXTS[salary.period]}`;
  if (min !== null && max !== null) {
    return min === max ? `${min} ${unit}` : `${min}–${max} ${unit}`;
  }
  if (min !== null) return `from ${min} ${unit}`;
  if (max !== null) return `up to ${max} ${unit}`;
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
