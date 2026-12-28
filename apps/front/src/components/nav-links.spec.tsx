// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { usePathname } from "next/navigation";
import { NavLinks } from "./nav-links";

// Unit tests of change 261222-0652. Names come from
// openspec/specs/front-pages/spec.md.

vi.mock("next/navigation", () => ({ usePathname: vi.fn() }));

/** The `href` of each link with `aria-current="page"`. */
function activeLinks(path: string, hrefs: string[]): (string | null)[] {
  vi.mocked(usePathname).mockReturnValue(path);
  render(
    <NavLinks
      label="Main"
      items={hrefs.map((href) => ({ href, label: href }))}
    />,
  );
  expect(screen.getByRole("navigation", { name: "Main" })).toBeDefined();
  return screen
    .getAllByRole("link")
    .filter((link) => link.getAttribute("aria-current") === "page")
    .map((link) => link.getAttribute("href"));
}

afterEach(() => {
  cleanup();
});

describe("Active item of a navigation", () => {
  it("Item of a child page is active", () => {
    expect(activeLinks("/vacancies/5", ["/vacancies", "/settings"])).toEqual([
      "/vacancies",
    ]);
  });

  it("Longest address wins", () => {
    expect(
      activeLinks("/settings/notifications", [
        "/settings",
        "/settings/notifications",
        "/settings/agent-access",
      ]),
    ).toEqual(["/settings/notifications"]);
  });

  it("Similar address is not active", () => {
    expect(activeLinks("/vacancies-archive", ["/vacancies"])).toEqual([]);
  });
});
