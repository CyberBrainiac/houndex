// @vitest-environment jsdom
import { cleanup, screen } from "@testing-library/react";
import { renderFeature } from "@/test/feature-test-utils";
import { V1, V3 } from "@/test/vacancy-test-data";
import { VacancyCard } from "./vacancy-card";

// Unit tests of change 261222-0654. Names come from
// openspec/specs/vacancy-pages/spec.md.

afterEach(() => {
  cleanup();
});

describe("Vacancy card", () => {
  it("Card with all data", () => {
    renderFeature(<VacancyCard vacancy={V1} />);

    expect(
      screen
        .getByRole("link", { name: "React developer" })
        .getAttribute("href"),
    ).toBe("/vacancies/1");
    const text = screen.getByRole("article").textContent;
    for (const part of [
      "Acme",
      "2000–3000 USD",
      "Kyiv, remote",
      "Published: 22 Dec 2026",
      "Checked: 22 Dec 2026, 18:00",
      "New",
    ]) {
      expect(text).toContain(part);
    }
  });

  it("Card of an anonymous vacancy", () => {
    renderFeature(<VacancyCard vacancy={V3} />);

    const text = screen.getByRole("article").textContent;
    expect(text).toContain("Company not shown");
    expect(text).toContain("Salary not shown");
  });
});

describe("Links to the original vacancy", () => {
  it("Vacancy on 2 sites", () => {
    renderFeature(<VacancyCard vacancy={V1} />);

    const links = ["Open on Djinni", "DOU"].map((name) =>
      screen.getByRole("link", { name }),
    );
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "https://example.com/djinni/1",
      "https://example.com/dou/1",
    ]);
    for (const link of links) {
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    }
    expect(screen.getByRole("article").textContent).toContain(
      "Also published on: DOU",
    );
  });

  it("Unsafe URL gives no link (SEC-03.6)", () => {
    renderFeature(
      <VacancyCard
        vacancy={{
          ...V1,
          sources: [{ site: "djinni", url: "javascript:alert(1)" }],
        }}
      />,
    );

    expect(screen.getByText("Djinni")).toBeDefined();
    expect(
      screen.getAllByRole("link").map((link) => link.getAttribute("href")),
    ).toEqual(["/vacancies/1"]);
  });
});
