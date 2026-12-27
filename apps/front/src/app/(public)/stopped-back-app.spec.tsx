// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { cookies } from "next/headers";
import PublicLayout from "./layout";
import HomePage from "./page";

// Unit test of change 261223-1514. Names come from
// openspec/specs/front-access/spec.md.
// The session module is the real one: only the cookies and `fetch` are mocks.

vi.mock("next/headers", () => ({
  cookies: vi.fn(),
  headers: async () => new Headers(),
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Session of a public page", () => {
  it("Public page opens with a stopped back app", async () => {
    vi.mocked(cookies).mockResolvedValue({
      get: (name: string) => ({ name, value: "a".repeat(43) }),
    } as Awaited<ReturnType<typeof cookies>>);
    const fetchMock = vi.fn().mockRejectedValue(new TypeError("fetch failed"));
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      await PublicLayout({
        children: await HomePage(),
        params: Promise.resolve({}),
      }),
    );

    expect(fetchMock).toHaveBeenCalled();
    expect(
      screen.getByRole("heading", {
        name: "A good nose for IT vacancies.",
      }),
    ).toBeDefined();
    expect(
      within(screen.getByRole("banner"))
        .getByRole("link", { name: "Sign in" })
        .getAttribute("href"),
    ).toBe("/sign-in");
  });
});
