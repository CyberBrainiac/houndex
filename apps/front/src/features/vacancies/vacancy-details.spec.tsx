// @vitest-environment jsdom
import { cleanup, screen, waitFor } from "@testing-library/react";
import { renderFeature, startMockBackApp } from "@/test/feature-test-utils";
import type { MockBackApp } from "@/test/mock-back-app";
import { V1, VACANCY_STORE } from "@/test/vacancy-test-data";
import { VacancyDetails } from "./vacancy-details";

// Unit tests of change 261222-0655. Names come from
// openspec/specs/vacancy-pages/spec.md.

const HTML = "<img src=x onerror=alert(1)>";

function heading(): string | null {
  return screen.getByRole("heading", { level: 1 }).textContent;
}

function statusInStore(id: number) {
  return backApp.data.vacancies.find((vacancy) => vacancy.id === id)?.status;
}

let backApp: MockBackApp;

beforeEach(() => {
  backApp = startMockBackApp(VACANCY_STORE);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Vacancy page", () => {
  it("Page of a vacancy", async () => {
    renderFeature(<VacancyDetails id={1} />);
    expect(heading()).toBe("Vacancy");
    expect(screen.getByText("Loading…")).toBeDefined();

    await screen.findByRole("heading", { name: "React developer" });
    const text = screen.getByRole("main").textContent;
    for (const part of [
      "Acme",
      "2000–3000 USD",
      "Open on Djinni",
      "HR contact: hr@acme.example",
    ]) {
      expect(text).toContain(part);
    }
    expect(screen.getByText("We build a web app.").tagName).toBe("P");
    expect(screen.getByText("You know React.").tagName).toBe("P");
  });

  it("Vacancy with no HR email", async () => {
    renderFeature(<VacancyDetails id={3} />);

    await screen.findByRole("heading", { name: "Next.js developer" });
    expect(screen.getByRole("main").textContent).not.toContain("HR contact");
  });

  it("HTML in a description stays text (SEC-03.4)", async () => {
    startMockBackApp({
      ...VACANCY_STORE,
      vacancies: [{ ...V1, description: HTML }],
    });
    const { container } = renderFeature(<VacancyDetails id={1} />);

    expect(await screen.findByText(HTML)).toBeDefined();
    expect(container.querySelector("img")).toBeNull();
  });

  it("Page of a closed vacancy", async () => {
    renderFeature(<VacancyDetails id={5} />);

    expect(await screen.findByText("This vacancy is closed.")).toBeDefined();
  });

  it("Unknown vacancy (SEC-01.2)", async () => {
    renderFeature(<VacancyDetails id={99} />);

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Vacancy 99 not found",
    );
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    expect(
      screen
        .getByRole("link", { name: "Back to vacancies" })
        .getAttribute("href"),
    ).toBe("/vacancies");
  });
});

describe("First visit of a vacancy", () => {
  it("New vacancy becomes viewed", async () => {
    renderFeature(<VacancyDetails id={1} />);

    await waitFor(() => expect(statusInStore(1)).toBe("viewed"));
  });

  it("Other status stays", async () => {
    renderFeature(<VacancyDetails id={4} />);
    await screen.findByRole("heading", { name: "Frontend developer" });
    // Longer than one call of the mock back app.
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(statusInStore(4)).toBe("applied");
  });
});
