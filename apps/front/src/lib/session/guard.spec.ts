import { DEMO_ADMIN, DEMO_CUSTOMER } from "@/test/session-test-utils";
import { requireAdmin, requireSession } from "./guard";
import { getSession } from "./session";

// Unit tests of change 261222-0651. Names come from
// openspec/specs/front-access/spec.md.

vi.mock("./session", () => ({ getSession: vi.fn() }));
vi.mock("next/navigation", async () =>
  (await import("@/test/session-test-utils")).navigationMock(),
);

describe("Protected page guard", () => {
  it("No session opens the sign-in page (SEC-01.6)", async () => {
    vi.mocked(getSession).mockResolvedValue(null);

    await expect(requireSession("/vacancies?status=applied")).rejects.toThrow(
      "REDIRECT /sign-in?next=%2Fvacancies%3Fstatus%3Dapplied",
    );
  });

  it("Session passes the guard", async () => {
    vi.mocked(getSession).mockResolvedValue(DEMO_CUSTOMER);

    expect(await requireSession("/vacancies")).toBe(DEMO_CUSTOMER);
  });
});

describe("Admin page guard", () => {
  it("Customer cannot open an admin page (SEC-01.4)", async () => {
    vi.mocked(getSession).mockResolvedValue(DEMO_CUSTOMER);

    await expect(requireAdmin("/admin/scrape-status")).rejects.toThrow(
      "NOT_FOUND",
    );
  });

  it("Admin opens an admin page (SEC-01.4)", async () => {
    vi.mocked(getSession).mockResolvedValue(DEMO_ADMIN);

    expect(await requireAdmin("/admin/scrape-status")).toBe(DEMO_ADMIN);
  });

  it("Admin page with no session (SEC-01.6)", async () => {
    vi.mocked(getSession).mockResolvedValue(null);

    await expect(requireAdmin("/admin/scrape-status")).rejects.toThrow(
      "REDIRECT /sign-in?next=%2Fadmin%2Fscrape-status",
    );
  });
});
