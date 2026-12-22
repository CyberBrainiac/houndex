// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { getSession } from "@/lib/session/session";
import { DEMO_CUSTOMER } from "@/test/session-test-utils";
import SignInPage from "./page";

// Unit tests of change 261222-0651. Names come from
// openspec/specs/front-access/spec.md.

vi.mock("@/lib/session/session", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getSession: vi.fn(),
}));
vi.mock("@/lib/session/actions", () => ({ startDemoSession: vi.fn() }));
vi.mock("next/navigation", async () =>
  (await import("@/test/session-test-utils")).navigationMock(),
);

function open(query: Record<string, string>) {
  return SignInPage({
    params: Promise.resolve({}),
    searchParams: Promise.resolve(query),
  });
}

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe("Sign-in page", () => {
  it("Demo buttons", async () => {
    vi.stubEnv("DEMO_MODE", "true");
    vi.mocked(getSession).mockResolvedValue(null);

    const { container } = render(await open({ next: "/vacancies/5" }));

    expect(
      screen.getByRole("heading", { name: "Sign in to Houndex" }),
    ).toBeDefined();
    expect(
      screen.getAllByRole("button").map((button) => button.textContent),
    ).toEqual(["Continue as a demo customer", "Continue as a demo admin"]);
    expect(
      container.querySelector<HTMLInputElement>('input[name="next"]')?.value,
    ).toBe("/vacancies/5");
  });

  it("Sign-in is not available", async () => {
    vi.stubEnv("DEMO_MODE", undefined);
    vi.mocked(getSession).mockResolvedValue(null);

    render(await open({}));

    expect(screen.getByText("Sign-in is not available yet.")).toBeDefined();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("Person with a session leaves the sign-in page", async () => {
    vi.stubEnv("DEMO_MODE", "true");
    vi.mocked(getSession).mockResolvedValue(DEMO_CUSTOMER);

    await expect(open({ next: "/vacancies/5" })).rejects.toThrow(
      "REDIRECT /vacancies/5",
    );
  });
});
