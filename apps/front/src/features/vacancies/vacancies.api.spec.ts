// @vitest-environment jsdom
import { resetDemoStore } from "@/lib/demo/demo-store";
import { R1 } from "@/test/search-request-test-data";
import { VACANCY_STORE } from "@/test/vacancy-test-data";
import { listVacancies, type VacancyQuery } from "./vacancies.api";

// Unit tests of the changes 261222-0654 to 261222-0656. Names come from
// openspec/specs/vacancy-pages/spec.md.

/** The IDs of the first page of the feed. */
async function feedIds(query: Partial<VacancyQuery> = {}): Promise<number[]> {
  const { items } = await listVacancies({ take: 20, skip: 0, ...query });
  return items.map(({ id }) => id);
}

beforeEach(() => {
  resetDemoStore(VACANCY_STORE);
});

describe("Vacancies of the feed", () => {
  it("Feed with no filter", async () => {
    const { items, total } = await listVacancies({ take: 20, skip: 0 });

    expect(items.map(({ id }) => id)).toEqual([1, 3, 4]);
    expect(total).toBe(3);
  });

  it("Minimum salary hides vacancies with no salary", async () => {
    expect(await feedIds({ minSalary: 1600 })).toEqual([1, 4]);
  });

  it("Minimum salary of the search request", async () => {
    resetDemoStore({
      ...VACANCY_STORE,
      searchRequests: [{ ...R1, minSalaryUsd: 2000 }],
    });

    expect(await feedIds()).toEqual([1]);
  });

  it("Filter by the keyword", async () => {
    expect(await feedIds({ keyword: "Next.js" })).toEqual([3]);
  });

  it("Filter by the status", async () => {
    expect(await feedIds({ status: "applied" })).toEqual([4]);
    expect(await feedIds({ status: "not_interested" })).toEqual([7]);
  });
});
