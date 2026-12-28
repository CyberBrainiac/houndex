import {
  type ChosenStatus,
  VACANCY_STATUSES,
  type VacancyStatus,
} from "@repo/shared";

// The texts of a vacancy status (openspec changes 261222-0654, VF9, design.md §3; 261223-1515, RA2).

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
