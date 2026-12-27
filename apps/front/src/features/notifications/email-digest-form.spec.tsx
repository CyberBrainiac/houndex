// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { resetDemoStore } from "@/lib/demo/demo-store";
import {
  NETWORK_ERROR_TEXT,
  networkError,
  renderFeature,
  startMockBackApp,
} from "@/test/feature-test-utils";
import { failure } from "@/test/mock-back-app";
import { updateNotificationSettings } from "./notifications.api";
import { NotificationsView } from "./notifications-view";

// Unit tests of change 261226-1414. Names come from
// openspec/specs/settings-pages/spec.md.

vi.mock("./notifications.api", { spy: true });

const digest = () =>
  screen.findByLabelText<HTMLInputElement>("Send the digest to my email");
const save = () =>
  fireEvent.click(screen.getByRole("button", { name: "Save" }));

beforeEach(() => {
  resetDemoStore();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Email digest setting", () => {
  it("Email digest is off at the start", async () => {
    startMockBackApp();
    renderFeature(<NotificationsView />);

    expect((await digest()).checked).toBe(false);
    expect(
      screen.getByText(
        "One email a day at most, at about 19:00 Kyiv time. No new vacancies, no email.",
      ),
    ).toBeDefined();
  });

  it("Customer turns the email digest on", async () => {
    const app = startMockBackApp();
    renderFeature(<NotificationsView />);
    fireEvent.click(await digest());
    save();

    expect((await screen.findByRole("status")).textContent).toBe(
      "The settings are saved.",
    );
    expect(app.requests.filter(({ method }) => method === "PUT")).toMatchObject(
      [{ path: "/notification-settings", body: { emailDigest: true } }],
    );
  });

  it("Email digest does not save", async () => {
    startMockBackApp();
    vi.mocked(updateNotificationSettings).mockRejectedValueOnce(networkError());
    renderFeature(<NotificationsView />);
    fireEvent.click(await digest());
    save();

    expect((await screen.findByRole("alert")).textContent).toBe(
      NETWORK_ERROR_TEXT,
    );
    expect((await digest()).checked).toBe(true);
  });

  it("Settings do not load", async () => {
    startMockBackApp().answer(
      "GET /notification-settings",
      failure(500, "INTERNAL_SERVER_ERROR", "Internal server error"),
    );
    renderFeature(<NotificationsView />);

    expect(
      await screen.findByRole("button", { name: "Try again" }),
    ).toBeDefined();
    expect(await screen.findByText("Telegram is not connected.")).toBeDefined();
  });
});
