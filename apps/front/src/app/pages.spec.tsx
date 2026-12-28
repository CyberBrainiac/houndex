// @vitest-environment jsdom
import { globSync } from "node:fs";
import path from "node:path";
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { ROUTE_ACCESS } from "@/lib/routes";
import { getSession } from "@/lib/session/session";
import { startMockBackApp } from "@/test/feature-test-utils";
import { DEMO_ADMIN, DEMO_CUSTOMER } from "@/test/session-test-utils";
import ProtectedLayout from "./(app)/(protected)/layout";
import { Providers } from "./providers";

// Unit tests of change 261222-0652. Names come from
// openspec/specs/front-pages/spec.md.

// The guards and the public pages get the same session.
vi.mock("@/lib/session/session", async (importOriginal) => {
  const getSession = vi.fn();
  return {
    ...(await importOriginal<object>()),
    getSession,
    getOptionalSession: getSession,
  };
});
vi.mock("@/lib/session/actions", () => ({
  startDevSession: vi.fn(),
  endSession: vi.fn(),
}));
vi.mock("next/navigation", async () =>
  (await import("@/test/session-test-utils")).navigationMock(),
);

/** The page list of the delta: the title and the first heading. */
const PAGE_LIST: Record<string, [title: string, heading: string]> = {
  "/": ["Houndex", "A good nose for IT vacancies."],
  "/sign-in": ["Sign in", "Sign in to Houndex"],
  "/privacy": ["Privacy policy", "Privacy policy"],
  "/terms": ["Terms of use", "Terms of use"],
  "/unsubscribe": ["Email digest", "Email digest"],
  "/vacancies": ["Vacancies", "Vacancies"],
  "/vacancies/[id]": ["Vacancy", "Vacancy"],
  "/applications": ["Applications", "Applications"],
  "/search-requests": ["Search requests", "Search requests"],
  "/search-requests/new": ["New search request", "New search request"],
  "/search-requests/[id]": ["Search request", "Search request"],
  "/settings": ["Account", "Account"],
  "/settings/notifications": ["Notifications", "Notifications"],
  "/settings/agent-access": ["Agent access", "Agent access"],
  "/admin/scrape-status": ["Scrape status", "Scrape status"],
};

interface PageModule {
  default: (props: {
    params: Promise<{ id: string }>;
    searchParams: Promise<Record<string, string | string[]>>;
  }) => Promise<ReactElement> | ReactElement;
  metadata?: { title?: string };
}

const appFolder = path.resolve(import.meta.dirname);
const FILES = new Map(
  globSync("**/page.tsx", { cwd: appFolder }).map((file) => {
    const parts = file.split(/[\\/]/).slice(0, -1);
    const route = parts.filter((part) => !part.startsWith("(")).join("/");
    return [`/${route}`, path.join(appFolder, file)];
  }),
);

function load(route: string): Promise<PageModule> {
  const file = FILES.get(route);
  if (!file) throw new Error(`No page.tsx for ${route}`);
  return import(/* @vite-ignore */ file) as Promise<PageModule>;
}

/** Calls the page as Next.js does. */
async function call(
  route: string,
  id = "1",
  query: Record<string, string> = {},
): Promise<ReactElement> {
  const page = await load(route);
  return page.default({
    params: Promise.resolve({ id }),
    searchParams: Promise.resolve(query),
  });
}

function routesWith(...levels: string[]): string[] {
  return Object.keys(ROUTE_ACCESS).filter((route) =>
    levels.includes(ROUTE_ACCESS[route]),
  );
}

beforeEach(() => {
  vi.mocked(getSession).mockResolvedValue(null);
  startMockBackApp();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Title and heading of each page", () => {
  it("Pages show their titles and headings", async () => {
    vi.mocked(getSession).mockResolvedValue(DEMO_ADMIN);
    expect(Object.keys(ROUTE_ACCESS).sort()).toEqual(
      Object.keys(PAGE_LIST).sort(),
    );

    for (const [route, [title, heading]] of Object.entries(PAGE_LIST)) {
      const { metadata } = await load(route);
      if (route !== "/") expect(metadata?.title).toBe(title);
      if (route === "/sign-in") continue;

      render(<Providers>{await call(route)}</Providers>);

      expect(screen.getAllByRole("main")).toHaveLength(1);
      expect(
        screen
          .getAllByRole("heading", { level: 1 })
          .map((element) => element.textContent),
      ).toEqual([heading]);
      cleanup();
    }
  });
});

describe("Guard of each protected page", () => {
  it("Each protected page needs a session (SEC-01.6)", async () => {
    const routes = routesWith("customer", "admin");
    expect(routes).toHaveLength(10);

    for (const route of routes) {
      const next = encodeURIComponent(route.replace("[id]", "1"));
      await expect(call(route)).rejects.toThrow(
        `REDIRECT /sign-in?next=${next}`,
      );
    }
  });

  it("Each admin page refuses a customer (SEC-01.4)", async () => {
    vi.mocked(getSession).mockResolvedValue(DEMO_CUSTOMER);
    const routes = routesWith("admin");
    expect(routes).toHaveLength(1);

    for (const route of routes) {
      await expect(call(route)).rejects.toThrow("NOT_FOUND");
    }
  });
});

describe("Wrong ID in an address", () => {
  it("Wrong ID shows the not found page", async () => {
    vi.mocked(getSession).mockResolvedValue(DEMO_CUSTOMER);

    for (const route of ["/vacancies/[id]", "/search-requests/[id]"]) {
      await expect(call(route, "abc")).rejects.toThrow("NOT_FOUND");
      await expect(call(route, "0")).rejects.toThrow("NOT_FOUND");
    }
  });

  it("Wrong ID with no session opens the sign-in page (SEC-01.6)", async () => {
    await expect(call("/vacancies/[id]", "abc")).rejects.toThrow(
      "REDIRECT /sign-in?next=%2Fvacancies%2Fabc",
    );
  });
});

describe("Placeholder of the legal pages", () => {
  it("Legal pages open with no session", async () => {
    for (const route of ["/privacy", "/terms"]) {
      render(await call(route));

      expect(
        screen.getByText("The text of this page is not ready yet."),
      ).toBeDefined();
      cleanup();
    }
  });
});

// Unit test of change 261223-1352.
describe("Pages of errors have no header", () => {
  it("Protected part has no error files", () => {
    const files = globSync("**/{error,not-found}.tsx", {
      cwd: path.join(appFolder, "(app)"),
    });
    expect(files).toEqual([]);
  });
});

// Unit test of change 261222-0654. The names come from
// openspec/specs/vacancy-pages/spec.md.
describe("Filters in the address", () => {
  it("Sign-in keeps the filters (SEC-01.6)", async () => {
    await expect(
      call("/vacancies", "1", { status: "applied", page: "0" }),
    ).rejects.toThrow("REDIRECT /sign-in?next=%2Fvacancies%3Fstatus%3Dapplied");
  });
});

// Unit tests of the changes 261223-1515 and 261226-1414. Names come from
// openspec/specs/front-demo-data/spec.md.
describe("Notice of the demo data", () => {
  /** Renders the page inside the layout of the protected pages. */
  async function open(route: string) {
    vi.mocked(getSession).mockResolvedValue(DEMO_CUSTOMER);
    render(
      <Providers>
        {await ProtectedLayout({
          children: await call(route),
          params: Promise.resolve({}),
        })}
      </Providers>,
    );
  }

  it("Page with demo data shows the notice", async () => {
    for (const [route, text] of [
      [
        "/settings/notifications",
        "Demo data: the Telegram bot does not work yet.",
      ],
      [
        "/settings/agent-access",
        "Demo data: Houndex does not save the changes on this page yet.",
      ],
    ]) {
      await open(route);

      expect((await screen.findByRole("note")).textContent).toBe(text);
      cleanup();
    }
  });

  it("Page with real data has no notice", async () => {
    await open("/vacancies");

    expect(screen.queryByRole("note")).toBeNull();
  });
});
