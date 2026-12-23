// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { getOptionalSession } from "@/lib/session/session";
import { DEMO_CUSTOMER } from "@/test/session-test-utils";
import HomePage from "./page";

// Unit tests of change 261223-1353. Names come from
// openspec/changes/261223-1353-home-page-layout/specs/front-pages/spec.md.

vi.mock("@/lib/session/session", () => ({ getOptionalSession: vi.fn() }));

/** The part of the page with the `h2`. */
function part(heading: string) {
  const section = screen
    .getByRole("heading", { level: 2, name: heading })
    .closest("section");
  if (!section) throw new Error(`No section for ${heading}`);
  return within(section);
}

const hrefs = (name: string) =>
  within(screen.getByRole("main"))
    .getAllByRole("link", { name })
    .map((link) => link.getAttribute("href"));

beforeEach(() => {
  vi.mocked(getOptionalSession).mockResolvedValue(null);
});

afterEach(() => {
  cleanup();
});

describe("Home page", () => {
  it("Home page with no session", async () => {
    render(await HomePage());

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "A good nose for IT vacancies.",
    );
    const text = screen.getByRole("main").textContent;
    for (const site of ["Djinni", "DOU", "Happy Monday"]) {
      expect(text).toContain(site);
    }
    expect(hrefs("Sign in")).toEqual(["/sign-in", "/sign-in"]);
  });

  it("Home page with a session", async () => {
    vi.mocked(getOptionalSession).mockResolvedValue(DEMO_CUSTOMER);
    render(await HomePage());

    expect(hrefs("Open vacancies")).toEqual(["/vacancies", "/vacancies"]);
    expect(
      within(screen.getByRole("main")).queryByRole("link", { name: "Sign in" }),
    ).toBeNull();
  });
});

describe("Parts of the home page", () => {
  it("Headings of the parts", async () => {
    render(await HomePage());

    expect(
      screen
        .getAllByRole("heading", { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual([
      "Many vacancies, one list.",
      "How it works",
      "Not one more aggregator.",
      "A tracker that fills itself.",
      "Works with your AI agent.",
      "Your data stays yours.",
      "Houndex is free.",
    ]);
  });

  it("Link to the steps", async () => {
    render(await HomePage());

    expect(hrefs("See how it works")).toEqual(["#how-it-works"]);
    const steps = part("How it works");
    expect(steps.getAllByRole("listitem")).toHaveLength(3);
    expect(document.getElementById("how-it-works")).toBe(
      screen.getByRole("heading", { name: "How it works" }).closest("section"),
    );
  });

  it("AI agents and the source code", async () => {
    render(await HomePage());

    expect(
      part("Works with your AI agent.").getByText(
        /Connect Claude or another agent that supports MCP\./,
      ),
    ).toBeDefined();
    expect(
      part("Your data stays yours.")
        .getByRole("link", { name: "Read the code" })
        .getAttribute("href"),
    ).toBe("https://github.com/CyberBrainiac/houndex");
  });
});

describe("Template of a vacancy card", () => {
  it("Template shows field names", async () => {
    render(await HomePage());

    const list = part("Many vacancies, one list.");
    const card = list.getByRole("article");
    expect(within(card).getByText("[Vacancy title]")).toBeDefined();
    expect(within(card).getByText("[Company name]")).toBeDefined();
    expect(
      list.getByText(
        "This is the template of a card. It shows no real vacancy.",
      ),
    ).toBeDefined();
    expect(list.queryByRole("link")).toBeNull();
    expect(list.queryByRole("button")).toBeNull();
  });
});

describe("Benefits of Houndex", () => {
  it("Cards of the benefits", async () => {
    render(await HomePage());

    const benefits = part("Not one more aggregator.");
    expect(
      within(benefits.getByRole("list", { name: "Benefits of Houndex" }))
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual([
      "Direct source links",
      "Highly customizable",
      "Automatic deduplication",
      "Targeted notifications",
      "Freshness control",
      "Unbiased ranking",
      "Application tracking",
    ]);
    expect(benefits.queryByRole("table")).toBeNull();
  });

  it("Customizable notifications", async () => {
    render(await HomePage());

    const card = screen
      .getByRole("heading", { name: "Highly customizable" })
      .closest("li");
    expect(card?.textContent).toContain(
      "Choose the sources of your notifications, their frequency and even the exact time.",
    );
  });
});

describe("Template of the application list", () => {
  const list = () =>
    part("A tracker that fills itself.").getByRole("list", {
      name: "Template of the application list",
    });

  it("Agent updates the statuses", async () => {
    render(await HomePage());

    const rows = within(list())
      .getAllByRole("listitem")
      .map((row) => row.textContent);
    expect(
      rows.some(
        (text) =>
          text?.includes("Tech interview") &&
          text.includes("Updated by your agent. Before: HR interview"),
      ),
    ).toBe(true);
    expect(rows.some((text) => text?.includes("Updated by you"))).toBe(true);
    expect(within(list()).getByText("Updated by you")).toBeDefined();
    expect(
      screen.getByText("The agent changes a status only after you allow it."),
    ).toBeDefined();
  });

  it("Template shows no real application", async () => {
    render(await HomePage());

    for (const row of within(list()).getAllByRole("listitem")) {
      expect(within(row).getByText("[Vacancy title]")).toBeDefined();
      expect(within(row).getByText("[Company name]")).toBeDefined();
    }
    expect(
      screen.getByText(
        "This is the template of the list. It shows no real application.",
      ),
    ).toBeDefined();
  });
});
