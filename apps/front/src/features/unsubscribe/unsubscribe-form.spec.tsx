// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from "@testing-library/react";
import UnsubscribePage from "@/app/(public)/unsubscribe/page";
import {
  NETWORK_ERROR_TEXT,
  networkError,
  renderFeature,
  startMockBackApp,
} from "@/test/feature-test-utils";
import { failure } from "@/test/mock-back-app";
import { unsubscribe } from "./unsubscribe.api";

// Unit tests of change 261226-1416. Names come from
// openspec/specs/email-unsubscribe/spec.md.

vi.mock("./unsubscribe.api", { spy: true });

const T1 = "5f0c6a52-6c0e-4b5e-9d57-3f1f0b7a1c11";
const BUTTON = { name: "Turn off the email digest" };
const WRONG_LINK =
  "This link does not work. Turn off the email digest in the settings.";

/** Opens the page as Next.js does. */
async function open(query: Record<string, string | string[]>) {
  renderFeature(
    await UnsubscribePage({
      params: Promise.resolve({}),
      searchParams: Promise.resolve(query),
    }),
  );
}
const click = () => fireEvent.click(screen.getByRole("button", BUTTON));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Unsubscribe page", () => {
  it("Page opens and changes nothing (SEC-01.10)", async () => {
    const app = startMockBackApp();
    await open({ token: T1 });

    expect(screen.getByRole("button", BUTTON)).toBeDefined();
    expect(app.requests).toEqual([]);
  });

  it("Person turns the digest off", async () => {
    const app = startMockBackApp();
    await open({ token: T1 });
    click();

    expect((await screen.findByRole("status")).textContent).toBe(
      "The email digest is off. You can turn it on again in the settings.",
    );
    expect(app.requests).toMatchObject([
      {
        method: "POST",
        path: "/email-digests/unsubscribe",
        body: { token: T1 },
      },
    ]);
    expect(
      screen.getByRole("link", { name: "settings" }).getAttribute("href"),
    ).toBe("/settings/notifications");
  });

  it("Link of a deleted account", async () => {
    startMockBackApp().answer(
      "POST /email-digests/unsubscribe",
      failure(404, "RESOURCE_NOT_FOUND", "Digest not found"),
    );
    await open({ token: T1 });
    click();

    expect((await screen.findByRole("alert")).textContent).toBe(WRONG_LINK);
  });

  it("Address with no token", async () => {
    startMockBackApp();
    for (const query of [{}, { token: "abc" }, { token: ["a", "b"] }]) {
      await open(query);

      expect(screen.getByRole("main").textContent).toContain(WRONG_LINK);
      expect(screen.queryByRole("button")).toBeNull();
      cleanup();
    }
  });

  it("Digest does not go off", async () => {
    startMockBackApp();
    vi.mocked(unsubscribe).mockRejectedValueOnce(networkError());
    await open({ token: T1 });
    click();

    expect((await screen.findByRole("alert")).textContent).toBe(
      NETWORK_ERROR_TEXT,
    );
    expect(screen.getByRole("button", BUTTON)).toBeDefined();
  });
});
