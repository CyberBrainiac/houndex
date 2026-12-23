// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { getOptionalSession } from "@/lib/session/session";
import { DEMO_CUSTOMER } from "@/test/session-test-utils";
import { Providers } from "../providers";
import PublicLayout from "./layout";

// Unit tests of the changes 261222-0652 and 261223-1352. Names come from
// openspec/changes/261223-1352-site-header/specs/front-pages/spec.md.

vi.mock("@/lib/session/session", () => ({ getOptionalSession: vi.fn() }));
vi.mock("@/lib/session/actions", () => ({ endSession: vi.fn() }));
vi.mock("next/navigation", async () =>
  (await import("@/test/session-test-utils")).navigationMock(),
);

async function renderLayout() {
  render(
    <Providers>
      {await PublicLayout({
        children: <main>Page</main>,
        params: Promise.resolve({}),
      })}
    </Providers>,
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
    expect(screen.getByRole("link", { name: "Sign in" }).classList).toContain(
      "bg-action",
    );
    expect(linksOf(screen.getByRole("contentinfo"))).toEqual({
      "Privacy policy": "/privacy",
      "Terms of use": "/terms",
      "Source code": "https://github.com/CyberBrainiac/houndex",
    });
  });

  it("Header with a session", async () => {
    vi.mocked(getOptionalSession).mockResolvedValue(DEMO_CUSTOMER);
    await renderLayout();

    const header = within(screen.getByRole("banner"));
    expect(header.getByRole("navigation", { name: "Main" })).toBeDefined();
    expect(header.getByRole("button", { name: "Account" })).toBeDefined();
    expect(header.queryByRole("link", { name: "Sign in" })).toBeNull();
  });
});
