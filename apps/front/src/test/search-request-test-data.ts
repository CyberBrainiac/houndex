import type { SearchRequest } from "@repo/shared";

// Shared data of the openspec changes 261222-0653 and 261223-1515.
// The journey server reads this file with no build, so it has no `@/` import.

export const R1: SearchRequest = {
  id: 1,
  keywords: ["react", "next.js"],
  excludeWords: ["senior"],
  minSalaryUsd: null,
  siteFilters: [{ site: "djinni", name: "exp_level", value: "2y" }],
};

export const R2: SearchRequest = {
  id: 2,
  keywords: ["qa"],
  excludeWords: [],
  minSalaryUsd: 1500,
  siteFilters: [],
};

export const LIMIT_TEXT =
  "You have 2 of 2 search requests. Delete one to create another.";
