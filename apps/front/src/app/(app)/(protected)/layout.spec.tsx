// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { getSession, type Session } from "@/lib/session/session";
import { DEMO_ADMIN, DEMO_CUSTOMER } from "@/test/session-test-utils";
import { Providers } from "../../providers";
import ProtectedLayout, { metadata } from "./layout";

// Unit tests of the changes 261222-0652 and 261223-1352. Names come from
// openspec/changes/261223-1352-site-header/specs/front-pages/spec.md.

vi.mock("@/lib/session/session", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getSession: vi.fn(),
}));
vi.mock("@/lib/session/actions", () => ({ endSession: vi.fn() }));
vi.mock("next/navigation", async () =>
  (await import("@/test/session-test-utils")).navigationMock(),
);

async function renderFor(session: Session) {
  vi.mocked(getSession).mockResolvedValue(session);
  render(
    <Providers>
      {await ProtectedLayout({
        children: <main>Page</main>,
        params: Promise.resolve({}),
      })}
    </Providers>,
  );
}

function navigationLinks(): (string | null)[] {
  return within(screen.getByRole("navigation", { name: "Main" }))
    .getAllByRole("link")
    .map((link) => link.getAttribute("href"));
}

beforeEach(() => {
  vi.stubEnv("DEMO_MODE", "true");
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe("Main navigation", () => {
  it("Navigation of a customer", async () => {
    await renderFor(DEMO_CUSTOMER);

    expect(navigationLinks()).toEqual([
      "/vacancies",
      "/applications",
      "/search-requests",
    ]);
  });

  it("Navigation of an admin", async () => {
    await renderFor(DEMO_ADMIN);

    expect(navigationLinks()).toEqual([
      "/vacancies",
      "/applications",
      "/search-requests",
    ]);
  });
});

describe("Account menu", () => {
  it("Account menu of a customer", async () => {
    await renderFor(DEMO_CUSTOMER);
    expect(screen.queryByText("customer@demo.example")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Account" }));

    expect(screen.getByText("Demo customer")).toBeDefined();
    expect(screen.getByText("customer@demo.example")).toBeDefined();
    expect(
      screen.getByRole("link", { name: "Settings" }).getAttribute("href"),
    ).toBe("/settings");
    expect(screen.getByRole("button", { name: "Sign out" })).toBeDefined();
    expect(screen.queryByRole("link", { name: "Scrape status" })).toBeNull();
  });

  it("Account menu of an admin (SEC-01.4)", async () => {
    await renderFor(DEMO_ADMIN);

    fireEvent.click(screen.getByRole("button", { name: "Account" }));

    expect(
      screen.getByRole("link", { name: "Scrape status" }).getAttribute("href"),
    ).toBe("/admin/scrape-status");
  });
});

describe("Demo notice", () => {
  it("Notice in the demo mode", async () => {
    await renderFor(DEMO_CUSTOMER);

    expect(screen.getByRole("note").textContent).toBe(
      "Demo mode: the vacancies are not real, and a page reload deletes your changes.",
    );
  });
});

describe("No index of the protected pages", () => {
  it("Robots value of the protected pages", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});
