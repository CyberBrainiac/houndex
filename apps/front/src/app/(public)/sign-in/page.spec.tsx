// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { getOptionalSession } from "@/lib/session/session";
import { DEMO_CUSTOMER } from "@/test/session-test-utils";
import SignInPage from "./page";

// Unit tests of the changes 261222-0651 and 261223-1514. Names come from
// openspec/specs/front-access/spec.md.

vi.mock("@/lib/session/session", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getOptionalSession: vi.fn(),
}));
vi.mock("@/lib/session/actions", () => ({ startDevSession: vi.fn() }));
vi.mock("next/navigation", async () =>
  (await import("@/test/session-test-utils")).navigationMock(),
);

const TOKEN = "a".repeat(43);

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

beforeEach(() => {
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("DEV_ADMIN_TOKEN", TOKEN);
  vi.mocked(getOptionalSession).mockResolvedValue(null);
});

describe("Sign-in page", () => {
  it("Button of the developer", async () => {
    const { container } = render(await open({ next: "/vacancies/5" }));

    expect(
      screen.getByRole("heading", { name: "Sign in to Houndex" }),
    ).toBeDefined();
    expect(
      screen.getAllByRole("button").map((button) => button.textContent),
    ).toEqual(["Continue as the developer"]);
    expect(
      container.querySelector<HTMLInputElement>('input[name="next"]')?.value,
    ).toBe("/vacancies/5");
    expect(container.innerHTML).not.toContain(TOKEN);
  });

  it("Sign-in is not available", async () => {
    vi.stubEnv("NODE_ENV", "production");

    render(await open({}));

    expect(screen.getByText("Sign-in is not available yet.")).toBeDefined();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("Person with a session leaves the sign-in page", async () => {
    vi.mocked(getOptionalSession).mockResolvedValue(DEMO_CUSTOMER);

    await expect(open({ next: "/vacancies/5" })).rejects.toThrow(
      "REDIRECT /vacancies/5",
    );
  });
});
