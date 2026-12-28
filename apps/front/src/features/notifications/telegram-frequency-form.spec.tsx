// @vitest-environment jsdom
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { demoStore, resetDemoStore } from "@/lib/demo/demo-store";
import {
  NETWORK_ERROR_TEXT,
  networkError,
  renderFeature,
  startMockBackApp,
} from "@/test/feature-test-utils";
import { NotificationsView } from "./notifications-view";
import { updateTelegramFrequency } from "./telegram.api";

// Unit tests of change 261226-1414. Names come from
// openspec/specs/settings-pages/spec.md.

vi.mock("./telegram.api", { spy: true });

const frequency = (label: string) =>
  screen.findByLabelText<HTMLInputElement>(label);
const save = () =>
  fireEvent.click(screen.getByRole("button", { name: "Save the frequency" }));

beforeEach(() => {
  resetDemoStore();
  startMockBackApp();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Telegram frequency", () => {
  it("First value of the frequency", async () => {
    renderFeature(<NotificationsView />);

    const group = await screen.findByRole("group", { name: "Frequency" });
    const labels = within(group)
      .getAllByRole("radio")
      .map((radio) => radio.closest("label")?.textContent);
    expect(labels).toEqual([
      "2 times a day",
      "1 time a day",
      "1 time in 2 days",
    ]);
    expect((await frequency("1 time a day")).checked).toBe(true);
  });

  it("Customer saves the frequency", async () => {
    renderFeature(<NotificationsView />);
    fireEvent.click(await frequency("2 times a day"));
    save();

    expect((await screen.findByRole("status")).textContent).toBe(
      "The settings are saved.",
    );
    expect(demoStore().telegram.frequency).toBe("twice_a_day");
  });

  it("Frequency does not save", async () => {
    vi.mocked(updateTelegramFrequency).mockRejectedValueOnce(networkError());
    renderFeature(<NotificationsView />);
    fireEvent.click(await frequency("2 times a day"));
    save();

    expect((await screen.findByRole("alert")).textContent).toBe(
      NETWORK_ERROR_TEXT,
    );
    expect((await frequency("2 times a day")).checked).toBe(true);
  });
});
