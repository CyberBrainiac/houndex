// @vitest-environment jsdom
import {
  createSearchRequest,
  listSearchRequests,
} from "@/features/search-requests/search-requests.api";
import { resetDemoStore } from "./demo-store";

// Unit tests of change 261222-0653. Names come from
// openspec/specs/front-demo-data/spec.md.

const keywordsOf = async () =>
  (await listSearchRequests()).map(({ keywords }) => keywords);

beforeEach(() => {
  resetDemoStore();
});

describe("Demo store", () => {
  it("Change stays until a reset", async () => {
    await createSearchRequest({
      keywords: ["vue"],
      excludeWords: [],
      minSalaryUsd: null,
    });

    expect(await keywordsOf()).toEqual([["react", "next.js"], ["vue"]]);
    resetDemoStore();
    expect(await keywordsOf()).toEqual([["react", "next.js"]]);
  });

  it("Result is a copy", async () => {
    const [item] = await listSearchRequests();
    item.keywords.push("vue");

    expect(await keywordsOf()).toEqual([["react", "next.js"]]);
  });
});
