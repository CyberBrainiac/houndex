// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { resetDemoStore } from "@/lib/demo/demo-store";
import { renderFeature } from "@/test/feature-test-utils";
import { NotificationsView } from "./notifications-view";

// Unit tests of change 261222-0657. Names come from
// openspec/specs/settings-pages/spec.md.

afterEach(() => {
  cleanup();
});

describe("Telegram connection", () => {
  it("Customer connects Telegram", async () => {
    resetDemoStore();
    renderFeature(<NotificationsView />);
    expect(await screen.findByText("Telegram is not connected.")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Connect Telegram" }));

    expect(
      await screen.findByText(
        "Telegram is connected. The bot sends the new vacancies to you.",
      ),
    ).toBeDefined();
    expect(
      screen.getByRole("button", { name: "Disconnect Telegram" }),
    ).toBeDefined();
  });

  it("Customer disconnects Telegram", async () => {
    resetDemoStore({
      notificationSettings: {
        telegramConnected: true,
        emailDigest: false,
        frequency: "once_a_day",
      },
    });
    renderFeature(<NotificationsView />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Disconnect Telegram" }),
    );

    expect(await screen.findByText("Telegram is not connected.")).toBeDefined();
  });
});
