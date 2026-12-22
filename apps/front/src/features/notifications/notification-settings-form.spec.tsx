// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { demoStore, resetDemoStore } from "@/lib/demo/demo-store";
import {
  NETWORK_ERROR_TEXT,
  networkError,
  renderFeature,
} from "@/test/feature-test-utils";
import { updateNotificationSettings } from "./notifications.api";
import { NotificationsView } from "./notifications-view";

// Unit tests of change 261222-0657. Names come from
// openspec/specs/settings-pages/spec.md.

vi.mock("./notifications.api", { spy: true });

const digest = () =>
  screen.findByLabelText<HTMLInputElement>("Send the digest to my email");
const frequency = (label: string) =>
  screen.getByLabelText<HTMLInputElement>(label);

beforeEach(() => {
  resetDemoStore();
});

afterEach(() => {
  cleanup();
});

describe("Digest settings", () => {
  it("First values of the form", async () => {
    renderFeature(<NotificationsView />);

    expect((await digest()).checked).toBe(false);
    expect(frequency("1 time a day").checked).toBe(true);
  });

  it("Customer saves the digest", async () => {
    renderFeature(<NotificationsView />);
    fireEvent.click(await digest());
    fireEvent.click(frequency("2 times a day"));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect((await screen.findByRole("status")).textContent).toBe(
      "The settings are saved.",
    );
    expect(demoStore().notificationSettings).toMatchObject({
      emailDigest: true,
      frequency: "twice_a_day",
    });
  });

  it("Digest does not save", async () => {
    vi.mocked(updateNotificationSettings).mockRejectedValueOnce(networkError());
    renderFeature(<NotificationsView />);
    await digest();
    fireEvent.click(frequency("2 times a day"));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect((await screen.findByRole("alert")).textContent).toBe(
      NETWORK_ERROR_TEXT,
    );
    expect(frequency("2 times a day").checked).toBe(true);
  });
});
