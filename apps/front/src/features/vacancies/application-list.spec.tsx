// @vitest-environment jsdom
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { resetDemoStore } from "@/lib/demo/demo-store";
import {
  NETWORK_ERROR_TEXT,
  networkError,
  renderFeature,
} from "@/test/feature-test-utils";
import { STATUS_VACANCIES, VACANCY_STORE } from "@/test/vacancy-test-data";
import { ApplicationList } from "./application-list";
import { listApplications } from "./vacancies.api";

// Unit tests of the changes 261222-0656 and 261223-0746. Names come from
// openspec/specs/vacancy-pages/spec.md.

vi.mock("./vacancies.api", { spy: true });

/** The heading and the titles of each section on the screen. */
function sections(): [string | null, (string | null)[]][] {
  return screen.getAllByRole("region").map((region) => [
    within(region).getByRole("heading", { level: 2 }).textContent,
    within(region)
      .getAllByRole("heading", { level: 3 })
      .map((title) => title.textContent),
  ]);
}

beforeEach(() => {
  resetDemoStore(VACANCY_STORE);
});

afterEach(() => {
  cleanup();
});

describe("Applications page", () => {
  it("Applications in sections", async () => {
    renderFeature(<ApplicationList />);
    await screen.findByText("Applied (2)");

    expect(sections()).toEqual([
      ["Applied (2)", ["Frontend developer", "React intern"]],
    ]);
    const intern = screen.getAllByRole("listitem")[1];
    expect(within(intern).getByText("Closed")).toBeDefined();
    expect(
      within(intern)
        .getByRole("link", { name: "React intern" })
        .getAttribute("href"),
    ).toBe("/vacancies/5");
  });

  it("Status change moves an application", async () => {
    renderFeature(<ApplicationList />);
    const [frontend] = await screen.findAllByRole("listitem");
    fireEvent.change(within(frontend).getByLabelText("Status"), {
      target: { value: "hr_interview" },
    });

    await screen.findByText("HR interview (1)");
    expect(sections()).toEqual([
      ["HR interview (1)", ["Frontend developer"]],
      ["Applied (1)", ["React intern"]],
    ]);
  });

  it("Latest hiring stage comes first", async () => {
    resetDemoStore({ ...VACANCY_STORE, vacancies: STATUS_VACANCIES });
    renderFeature(<ApplicationList />);
    await screen.findByText("Offer (1)");

    expect(sections().map(([heading]) => heading)).toEqual([
      "Offer (1)",
      "C level interview (1)",
      "Tech interview (1)",
      "Test task (1)",
      "HR interview (1)",
      "Applied (1)",
      "Rejected (1)",
    ]);
  });

  it("No application", async () => {
    resetDemoStore({ ...VACANCY_STORE, vacancies: [] });
    renderFeature(<ApplicationList />);

    expect(
      await screen.findByText(
        'You have no applications. Set the status "Applied" on the page of a vacancy.',
      ),
    ).toBeDefined();
    expect(
      screen.getByRole("link", { name: "Open vacancies" }).getAttribute("href"),
    ).toBe("/vacancies");
  });

  it("Applications do not load", async () => {
    vi.mocked(listApplications).mockRejectedValueOnce(networkError());
    renderFeature(<ApplicationList />);

    expect((await screen.findByRole("alert")).textContent).toContain(
      NETWORK_ERROR_TEXT,
    );
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Applied (2)")).toBeDefined();
  });
});
