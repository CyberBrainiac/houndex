import { cookies } from "next/headers";
import { endSession, startDemoSession } from "./actions";

// Unit tests of change 261222-0651. Names come from
// openspec/specs/front-access/spec.md.

vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("next/navigation", async () =>
  (await import("@/test/session-test-utils")).navigationMock(),
);

const setCookie = vi.fn();
const deleteCookie = vi.fn();

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

beforeEach(() => {
  setCookie.mockReset();
  deleteCookie.mockReset();
  vi.mocked(cookies).mockResolvedValue({
    set: setCookie,
    delete: deleteCookie,
  } as unknown as Awaited<ReturnType<typeof cookies>>);
  vi.stubEnv("DEMO_MODE", "true");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("Start of a demo session", () => {
  it("Demo session has a safe cookie (SEC-04.6, SEC-04.11)", async () => {
    await expect(
      startDemoSession(form({ role: "customer", next: "/vacancies/5" })),
    ).rejects.toThrow("REDIRECT /vacancies/5");

    expect(setCookie).toHaveBeenCalledTimes(1);
    expect(setCookie).toHaveBeenCalledWith({
      name: "__Host-demo-session",
      value: "customer",
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
    });
  });

  it("Unknown role starts no session (SEC-01.7)", async () => {
    await expect(
      startDemoSession(form({ role: "root", next: "/vacancies" })),
    ).rejects.toThrow(/^REDIRECT \/sign-in$/);

    expect(setCookie).not.toHaveBeenCalled();
  });

  it("Action does nothing with the demo mode off (SEC-01.7)", async () => {
    vi.stubEnv("DEMO_MODE", undefined);

    await expect(
      startDemoSession(form({ role: "admin", next: "/vacancies" })),
    ).rejects.toThrow(/^REDIRECT \/sign-in$/);

    expect(setCookie).not.toHaveBeenCalled();
  });

  it("Changed form field cannot open another site (SEC-03.7)", async () => {
    await expect(
      startDemoSession(form({ role: "customer", next: "//evil.example" })),
    ).rejects.toThrow(/^REDIRECT \/vacancies$/);
  });
});

describe("Sign-out", () => {
  it("Sign-out deletes the session", async () => {
    await expect(endSession()).rejects.toThrow(/^REDIRECT \/$/);

    expect(deleteCookie).toHaveBeenCalledWith({
      name: "__Host-demo-session",
      secure: true,
      path: "/",
    });
  });
});
