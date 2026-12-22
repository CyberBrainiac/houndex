import { createDemoScrapeStatus } from "./demo-scrape-status";
import type { DemoStore } from "./demo-store";
import { createDemoVacancies } from "./demo-vacancies";

const DAY_MS = 24 * 60 * 60 * 1000;

/** The first data of the demo (openspec change 261222-0653, design.md §2). */
export function createDemoData(): DemoStore {
  const now = Date.now();
  return {
    searchRequests: [
      {
        id: 1,
        keywords: ["react", "next.js"],
        excludeWords: ["senior"],
        minSalaryUsd: null,
      },
    ],
    vacancies: createDemoVacancies(now),
    notificationSettings: {
      telegramConnected: false,
      // An email needs the consent of the customer (openspec change 261222-0657, SG3).
      emailDigest: false,
      frequency: "once_a_day",
    },
    agentTokens: [
      {
        id: 1,
        name: "Claude",
        createdAt: new Date(now - 3 * DAY_MS).toISOString(),
        lastUsedAt: null,
      },
    ],
    scrapeStatus: createDemoScrapeStatus(now),
  };
}
