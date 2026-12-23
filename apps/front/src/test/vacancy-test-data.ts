import type { VacancyDetailsData } from "@/features/vacancies/vacancy";
import { R1 } from "./search-request-test-data";

// Shared data of the openspec changes 261222-0654 and 261222-0655: the search request R1 and the vacancies V1 to V7.

function vacancy(
  id: number,
  fields: Partial<VacancyDetailsData>,
): VacancyDetailsData {
  return {
    id,
    title: "React developer",
    companyName: "Acme",
    salary: null,
    cities: [],
    remote: null,
    keywords: ["react"],
    sources: [{ site: "djinni", url: `https://example.com/djinni/${id}` }],
    // V1 is the newest: each next one is one day older.
    publishedAt: new Date(Date.UTC(2026, 11, 23 - id, 8, 5)).toISOString(),
    lastCheckedAt: "2026-12-22T16:00:00Z",
    closed: false,
    status: "new",
    description: "We build a web app.",
    hrEmail: null,
    ...fields,
  };
}

export const V1 = vacancy(1, {
  description: "We build a web app.\n\nYou know React.",
  hrEmail: "hr@acme.example",
  salary: { min: 2000, max: 3000, currency: "USD" },
  cities: ["Kyiv"],
  remote: true,
  sources: [
    { site: "djinni", url: "https://example.com/djinni/1" },
    { site: "dou", url: "https://example.com/dou/1" },
  ],
});
export const V2 = vacancy(2, {
  title: "Senior React developer",
  companyName: "Globex",
  salary: { min: 5000, max: 6000, currency: "USD" },
  sources: [{ site: "dou", url: "https://example.com/dou/2" }],
});
export const V3 = vacancy(3, {
  title: "Next.js developer",
  companyName: null,
  keywords: ["next.js"],
  status: "viewed",
});
export const V4 = vacancy(4, {
  title: "Frontend developer",
  companyName: "Initech",
  salary: { min: 1500, max: 1500, currency: "EUR" },
  sources: [{ site: "happymonday", url: "https://example.com/happymonday/4" }],
  status: "applied",
});
export const V5 = vacancy(5, {
  title: "React intern",
  companyName: "Umbrella",
  salary: { min: 500, max: 700, currency: "USD" },
  sources: [{ site: "dou", url: "https://example.com/dou/5" }],
  closed: true,
  status: "applied",
});
export const V6 = vacancy(6, {
  title: "Vue developer",
  companyName: "Hooli",
  salary: { min: 2500, max: 2500, currency: "USD" },
  keywords: ["vue"],
});
export const V7 = vacancy(7, {
  title: "React Native developer",
  salary: { min: 3000, max: null, currency: "USD" },
  sources: [{ site: "dou", url: "https://example.com/dou/7" }],
  status: "not_interested",
});

/** One vacancy for each status (openspec change 261223-0746). V101 is the newest. */
export const STATUS_VACANCIES = (
  [
    "new",
    "viewed",
    "applied",
    "hr_interview",
    "test_task",
    "tech_interview",
    "c_level_interview",
    "offer",
    "rejected",
    "not_interested",
  ] as const
).map((status, i) => vacancy(101 + i, { title: status, status }));

/** The demo store of the examples. */
export const VACANCY_STORE = {
  searchRequests: [R1],
  vacancies: [V1, V2, V3, V4, V5, V6, V7],
};
