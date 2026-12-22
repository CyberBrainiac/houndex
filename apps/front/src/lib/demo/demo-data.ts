import type { DemoStore } from "./demo-store";
import { createDemoVacancies } from "./demo-vacancies";

/** The first data of the demo (openspec change 261222-0653, design.md §2). */
export function createDemoData(): DemoStore {
  return {
    searchRequests: [
      {
        id: 1,
        keywords: ["react", "next.js"],
        excludeWords: ["senior"],
        minSalaryUsd: null,
      },
    ],
    vacancies: createDemoVacancies(Date.now()),
  };
}
