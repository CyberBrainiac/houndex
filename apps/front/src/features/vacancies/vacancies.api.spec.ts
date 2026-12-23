// @vitest-environment jsdom
import { ApiError } from "@/lib/api";
import { resetDemoStore } from "@/lib/demo/demo-store";
import { R1 } from "@/test/search-request-test-data";
import { STATUS_VACANCIES, VACANCY_STORE } from "@/test/vacancy-test-data";
import {
  getVacancy,
  listApplications,
  listVacancies,
  setVacancyStatus,
  type VacancyQuery,
} from "./vacancies.api";

// Unit tests of the changes 261222-0654 to 261222-0656 and 261223-0746. Names come from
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

describe("Data of one vacancy", () => {
  it("Closed vacancy has data", async () => {
    expect(await getVacancy(5)).toMatchObject({
      title: "React intern",
      closed: true,
    });
  });

  it("Unknown ID is refused (SEC-01.2)", async () => {
    for (const call of [
      () => getVacancy(99),
      () => setVacancyStatus(99, "applied"),
    ]) {
      const error = await call().catch((e: unknown) => e);
      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({
        code: "RESOURCE_NOT_FOUND",
        status: 404,
        message: "Vacancy 99 not found",
      });
    }
  });
});

describe("Vacancies of the applications page", () => {
  const applicationIds = async () =>
    (await listApplications()).map(({ id }) => id);

  it("Closed vacancy stays in the applications", async () => {
    expect(await applicationIds()).toEqual([4, 5]);
  });

  it("Deleted search request keeps the applications", async () => {
    resetDemoStore({ ...VACANCY_STORE, searchRequests: [] });

    expect(await applicationIds()).toEqual([4, 5]);
  });

  it("Each hiring stage is an application", async () => {
    resetDemoStore({ ...VACANCY_STORE, vacancies: STATUS_VACANCIES });

    expect((await listApplications()).map(({ status }) => status)).toEqual([
      "applied",
      "hr_interview",
      "test_task",
      "tech_interview",
      "c_level_interview",
      "offer",
      "rejected",
    ]);
  });
});
