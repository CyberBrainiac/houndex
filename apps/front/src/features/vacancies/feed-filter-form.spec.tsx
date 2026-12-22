// @vitest-environment jsdom
import { screen, within } from "@testing-library/react";
import { renderFeature } from "@/test/feature-test-utils";
import { FeedFilterForm } from "./feed-filter-form";

// Unit test of change 261222-0654. Names come from
// openspec/specs/vacancy-pages/spec.md.

describe("Filter form", () => {
  it("Form shows the filters of the address", () => {
    renderFeature(
      <FeedFilterForm
        filters={{ status: "applied", minSalary: 2000, page: 2 }}
        keywords={["react", "next.js"]}
      />,
    );

    expect(screen.getByLabelText<HTMLSelectElement>("Status").value).toBe(
      "applied",
    );
    expect(
      screen.getByLabelText<HTMLInputElement>("Minimum salary, USD").value,
    ).toBe("2000");
    expect(
      within(screen.getByLabelText("Keyword"))
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(["All", "react", "next.js"]);
    expect(
      screen
        .getByRole("link", { name: "Clear the filters" })
        .getAttribute("href"),
    ).toBe("/vacancies");
  });
});
