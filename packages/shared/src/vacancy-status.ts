// The status of a vacancy for one customer (openspec change 261223-0916, VS2, VS3). The lists are
// values: the back app checks the input with them, and the front app shows them.

/** All statuses, in the order of the hiring steps. */
export const VACANCY_STATUSES = [
  'new',
  'viewed',
  'applied',
  'hr_interview',
  'test_task',
  'tech_interview',
  'c_level_interview',
  'offer',
  'rejected',
  'not_interested',
] as const;

export type VacancyStatus = (typeof VACANCY_STATUSES)[number];

/** The statuses that a customer can choose. `new` is not stored: it means "no status". */
export type ChosenStatus = Exclude<VacancyStatus, 'new'>;

/** The statuses of an application, in the order of the groups on the page. */
export const APPLICATION_STATUSES: readonly ChosenStatus[] = [
  'offer',
  'c_level_interview',
  'tech_interview',
  'test_task',
  'hr_interview',
  'applied',
  'rejected',
];
