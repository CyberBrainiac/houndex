import { startMockBackApp } from "@/test/feature-test-utils";
import { failure, type MockBackApp } from "@/test/mock-back-app";
import { GET, POST } from "./route";

// Unit tests of change 261226-1416. Names come from
// openspec/specs/email-unsubscribe/spec.md.

const T1 = "5f0c6a52-6c0e-4b5e-9d57-3f1f0b7a1c11";
const ADDRESS = "https://app.example/api/unsubscribe";

/** The request of Gmail: a form body (RFC 8058). The cookie is an attack. */
function oneClick(query: string): Promise<Response> {
  return POST(
    new Request(`${ADDRESS}${query}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Cookie: "__Host-session=secret",
      },
      body: "List-Unsubscribe=One-Click",
    }),
  );
}

let app: MockBackApp;

beforeEach(() => {
  app = startMockBackApp();
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("One-click unsubscribe", () => {
  it("Mail service turns the digest off", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const response = await oneClick(`?token=${T1}`);

    expect(response.status).toBe(200);
    expect(await response.text()).toBe("");
    expect(app.requests).toMatchObject([
      {
        method: "POST",
        path: "/email-digests/unsubscribe",
        body: { token: T1 },
      },
    ]);
    const headers = new Headers(fetchSpy.mock.calls[0]?.[1]?.headers);
    expect(headers.has("Cookie")).toBe(false);
  });

  it("Mail service has a wrong token (SEC-02.1)", async () => {
    expect((await oneClick("?token=abc")).status).toBe(404);
    expect((await oneClick("")).status).toBe(404);
    expect(app.requests).toEqual([]);
  });

  it("Back app does not answer", async () => {
    app.answer(
      "POST /email-digests/unsubscribe",
      failure(500, "INTERNAL_SERVER_ERROR", "Internal server error"),
    );

    expect((await oneClick(`?token=${T1}`)).status).toBe(503);
  });

  it("Address of the header opens as a link (SEC-01.10)", () => {
    const response = GET(new Request(`${ADDRESS}?token=${T1}`));

    expect(response.status).toBe(303);
    expect(response.headers.get("Location")).toBe(`/unsubscribe?token=${T1}`);
    expect(app.requests).toEqual([]);
  });
});
