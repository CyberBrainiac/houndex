import { cookies } from "next/headers";
import { endSession, startDevSession } from "./actions";

// Unit tests of the changes 261222-0651 and 261223-1514. Names come from
// openspec/specs/front-access/spec.md.

vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("next/navigation", async () =>
  (await import("@/test/session-test-utils")).navigationMock(),
);

const TOKEN = "a".repeat(43);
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
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("DEV_ADMIN_TOKEN", TOKEN);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("Start of a development session", () => {
  it("Development session has a safe cookie (SEC-04.6, SEC-04.11)", async () => {
    await expect(
      startDevSession(form({ next: "/vacancies/5" })),
    ).rejects.toThrow(/^REDIRECT \/vacancies\/5$/);

    expect(setCookie).toHaveBeenCalledTimes(1);
    expect(setCookie).toHaveBeenCalledWith({
      name: "__Host-session",
      value: TOKEN,
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
    });
  });

  it("Action does nothing outside development (SEC-01.7)", async () => {
    vi.stubEnv("NODE_ENV", "production");

    await expect(
      startDevSession(form({ next: "/vacancies" })),
    ).rejects.toThrow(/^REDIRECT \/sign-in$/);

    expect(setCookie).not.toHaveBeenCalled();
  });

  it("Action does nothing with no token (SEC-01.7)", async () => {
    vi.stubEnv("DEV_ADMIN_TOKEN", undefined);

    await expect(
      startDevSession(form({ next: "/vacancies" })),
    ).rejects.toThrow(/^REDIRECT \/sign-in$/);

    expect(setCookie).not.toHaveBeenCalled();
  });

  it("Changed form field cannot open another site (SEC-03.7)", async () => {
    await expect(
      startDevSession(form({ next: "//evil.example" })),
    ).rejects.toThrow(/^REDIRECT \/vacancies$/);
  });
});

describe("Sign-out", () => {
  it("Sign-out deletes the session", async () => {
    await expect(endSession()).rejects.toThrow(/^REDIRECT \/$/);

    expect(deleteCookie).toHaveBeenCalledWith({
      name: "__Host-session",
      secure: true,
      path: "/",
    });
  });
});
