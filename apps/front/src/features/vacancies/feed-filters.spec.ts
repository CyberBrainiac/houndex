import { feedPath, parseFeedFilters } from "./feed-filters";

// Unit tests of change 261222-0654. Names come from
// openspec/specs/vacancy-pages/spec.md.

describe("Filters in the address", () => {
  it("Address gives the filters", () => {
    expect(
      parseFeedFilters({
        status: "applied",
        minSalary: "2000",
        keyword: "next.js",
        page: "2",
      }),
    ).toEqual({
      status: "applied",
      minSalary: 2000,
      keyword: "next.js",
      page: 2,
    });
  });

  it("Wrong values are ignored", () => {
    expect(
      parseFeedFilters({
        status: "root",
        minSalary: "-5",
        keyword: "",
        page: "0",
      }),
    ).toEqual({ page: 1 });
    expect(parseFeedFilters({ status: ["applied", "new"] })).toEqual({
      page: 1,
    });
  });

  it("Filters give the address", () => {
    expect(feedPath({ status: "applied", keyword: "c++", page: 1 })).toBe(
      "/vacancies?status=applied&keyword=c%2B%2B",
    );
    expect(feedPath({})).toBe("/vacancies");
  });
});
