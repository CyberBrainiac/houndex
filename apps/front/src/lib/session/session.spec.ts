import { cookies, headers } from "next/headers";
import { errorBody, jsonResponse, rejection } from "@/lib/api/test-utils";
import { DEMO_CUSTOMER } from "@/test/session-test-utils";
import { getSession } from "./session";

// Unit tests of the changes 261223-1514 and 261226-1419. Names come from
// openspec/specs/front-access/spec.md.

vi.mock("next/headers", () => ({ cookies: vi.fn(), headers: vi.fn() }));

const TOKEN = "a".repeat(43);
const fetchMock = vi.fn<typeof fetch>();

/** The request has the cookies `theme=dark` and `__Host-session` with the value. */
function setCookie(value?: string): void {
  const values: Record<string, string | undefined> = {
    theme: "dark",
    "__Host-session": value,
  };
  vi.mocked(cookies).mockResolvedValue({
    get: (name: string) =>
      values[name] === undefined ? undefined : { name, value: values[name] },
  } as Awaited<ReturnType<typeof cookies>>);
}

/** The page request has this `X-Forwarded-For`, or none. */
function setForwardedFor(value?: string): void {
  vi.mocked(headers).mockResolvedValue(
    new Headers(
      value === undefined ? {} : { "X-Forwarded-For": value },
    ) as Awaited<ReturnType<typeof headers>>,
  );
}

beforeEach(() => {
  setForwardedFor();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("NEXT_PUBLIC_API_URL", "http://localhost:3000");
  // The log of a failed call is checked in api-log.spec.ts.
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  fetchMock.mockReset();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("Session of the back app", () => {
  it("Cookie gives the session", async () => {
    setCookie(TOKEN);
    fetchMock.mockResolvedValue(
      jsonResponse(200, {
        success: true,
        data: { ...DEMO_CUSTOMER, createdAt: "2026-12-23T08:00:00.000Z" },
        statusCode: 200,
      }),
    );

    expect(await getSession()).toEqual(DEMO_CUSTOMER);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://localhost:3000/me");
    expect(init?.method).toBe("GET");
    expect(new Headers(init?.headers).get("Cookie")).toBe(
      `__Host-session=${TOKEN}`,
    );
  });

  it("No cookie gives no session", async () => {
    setCookie();

    expect(await getSession()).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("Wrong cookie value sends no request (SEC-03.13)", async () => {
    for (const value of ["a; other=1", "a\nb", "a\n", "a".repeat(201)]) {
      setCookie(value);

      expect(await getSession()).toBeNull();
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("Refused cookie gives no session (SEC-01.3)", async () => {
    setCookie(TOKEN);
    fetchMock.mockResolvedValue(
      jsonResponse(
        401,
        errorBody(401, { message: "Unauthorized", errorCode: "UNAUTHORIZED" }),
      ),
    );

    expect(await getSession()).toBeNull();
  });

  it("Stopped back app is not a sign-out", async () => {
    setCookie(TOKEN);
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));

    expect(await rejection(getSession())).toMatchObject({
      name: "ApiError",
      code: "NETWORK_ERROR",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("Client IP address of the session request", () => {
  /** The header `X-Forwarded-For` of the `GET /me` request. */
  async function sentAddress(): Promise<string | null> {
    setCookie(TOKEN);
    fetchMock.mockResolvedValue(
      jsonResponse(200, {
        success: true,
        data: DEMO_CUSTOMER,
        statusCode: 200,
      }),
    );
    await getSession();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    return new Headers(fetchMock.mock.calls[0][1]?.headers).get(
      "X-Forwarded-For",
    );
  }

  it("Session request has the client IP address (SEC-09.8)", async () => {
    setForwardedFor("203.0.113.7");

    expect(await sentAddress()).toBe("203.0.113.7");
  });

  it("List of addresses is not sent (SEC-09.8)", async () => {
    setForwardedFor("198.51.100.1, 203.0.113.7");

    expect(await sentAddress()).toBeNull();
  });

  it("Missing address is not sent", async () => {
    setForwardedFor();

    expect(await sentAddress()).toBeNull();
  });
});
