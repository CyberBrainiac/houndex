// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { getOptionalSession } from "@/lib/session/session";
import { DEMO_CUSTOMER } from "@/test/session-test-utils";
import PublicLayout from "./layout";

// Unit tests of change 261222-0652. Names come from
// openspec/specs/front-pages/spec.md.

vi.mock("@/lib/session/session", () => ({ getOptionalSession: vi.fn() }));

async function renderLayout() {
  render(
    await PublicLayout({
      children: <main>Page</main>,
      params: Promise.resolve({}),
    }),
  );
}

/** The links of the part as `text -> address`. */
function linksOf(part: HTMLElement): Record<string, string | null> {
  return Object.fromEntries(
    within(part)
      .getAllByRole("link")
      .map((link) => [link.textContent, link.getAttribute("href")]),
  );
}

afterEach(() => {
  cleanup();
});

describe("Public header and footer", () => {
  it("Header with no session", async () => {
    vi.mocked(getOptionalSession).mockResolvedValue(null);
    await renderLayout();

    expect(linksOf(screen.getByRole("banner"))).toEqual({
      Houndex: "/",
      "Sign in": "/sign-in",
    });
    expect(linksOf(screen.getByRole("contentinfo"))).toEqual({
      "Privacy policy": "/privacy",
      "Terms of use": "/terms",
    });
  });

  it("Header with a session", async () => {
    vi.mocked(getOptionalSession).mockResolvedValue(DEMO_CUSTOMER);
    await renderLayout();

    expect(linksOf(screen.getByRole("banner"))).toEqual({
      Houndex: "/",
      "Open vacancies": "/vacancies",
    });
  });
});
