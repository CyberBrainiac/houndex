import type { SearchRequest } from "@/features/search-requests/search-request";

// Shared data of openspec change 261222-0653.

export const R1: SearchRequest = {
  id: 1,
  keywords: ["react", "next.js"],
  excludeWords: ["senior"],
  minSalaryUsd: null,
};

export const R2: SearchRequest = {
  id: 2,
  keywords: ["qa"],
  excludeWords: [],
  minSalaryUsd: 1500,
};

export const LIMIT_TEXT =
  "You have 2 of 2 search requests. Delete one to create another.";
