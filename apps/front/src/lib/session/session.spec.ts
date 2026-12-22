import { cookies } from "next/headers";
import { getSession } from "./session";

// Unit tests of change 261222-0651. Names come from
// openspec/specs/front-access/spec.md.

vi.mock("next/headers", () => ({ cookies: vi.fn() }));

/** The request has the demo cookie with the value, or no cookie. */
function setCookie(value?: string): void {
  vi.mocked(cookies).mockResolvedValue({
    get: (name: string) =>
      name === "__Host-demo-session" && value !== undefined
        ? { name, value }
        : undefined,
  } as Awaited<ReturnType<typeof cookies>>);
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("Demo session", () => {
  it("Cookie gives the demo session", async () => {
    vi.stubEnv("DEMO_MODE", "true");

    setCookie("customer");
    expect(await getSession()).toEqual({
      id: "demo-customer",
      name: "Demo customer",
      email: "customer@demo.example",
      roles: [],
    });

    setCookie("admin");
    expect(await getSession()).toEqual({
      id: "demo-admin",
      name: "Demo admin",
      email: "admin@demo.example",
      roles: ["admin"],
    });
  });

  it("Demo mode off gives no session (SEC-10.2)", async () => {
    vi.stubEnv("DEMO_MODE", undefined);
    setCookie("admin");

    expect(await getSession()).toBeNull();
  });

  it("Unknown cookie value gives no session (SEC-03.13)", async () => {
    vi.stubEnv("DEMO_MODE", "true");

    for (const value of ["root", "__proto__", undefined]) {
      setCookie(value);
      expect(await getSession()).toBeNull();
    }
  });
});
