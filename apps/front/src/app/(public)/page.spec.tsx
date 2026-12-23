// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { getOptionalSession } from "@/lib/session/session";
import { DEMO_CUSTOMER } from "@/test/session-test-utils";
import HomePage from "./page";

// Unit tests of change 261222-0652. Names come from
// openspec/specs/front-pages/spec.md.

vi.mock("@/lib/session/session", () => ({ getOptionalSession: vi.fn() }));

afterEach(() => {
  cleanup();
});

describe("Home page", () => {
  it("Home page with no session", async () => {
    vi.mocked(getOptionalSession).mockResolvedValue(null);
    render(await HomePage());

    const main = screen.getByRole("main");
    for (const site of ["Djinni", "DOU", "Happy Monday"]) {
      expect(main.textContent).toContain(site);
    }
    expect(
      within(main).getByRole("link", { name: "Sign in" }).getAttribute("href"),
    ).toBe("/sign-in");
  });

  it("Home page with a session", async () => {
    vi.mocked(getOptionalSession).mockResolvedValue(DEMO_CUSTOMER);
    render(await HomePage());

    expect(
      within(screen.getByRole("main"))
        .getByRole("link", { name: "Open vacancies" })
        .getAttribute("href"),
    ).toBe("/vacancies");
  });
});
