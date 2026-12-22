// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { getQueryClient } from "@/lib/query-client";
import { endSession } from "@/lib/session/actions";
import {
  NETWORK_ERROR_TEXT,
  networkError,
  renderFeature,
} from "@/test/feature-test-utils";
import { deleteAccount } from "./account.api";
import { AccountSettings } from "./account-settings";

// Unit tests of change 261222-0657. Names come from
// openspec/specs/settings-pages/spec.md.

vi.mock("./account.api", { spy: true });
vi.mock("@/lib/session/actions", () => ({ endSession: vi.fn() }));

function renderAccount() {
  renderFeature(
    <AccountSettings name="Demo customer" email="customer@demo.example" />,
  );
}

function confirmDeletion() {
  fireEvent.click(screen.getByRole("button", { name: "Delete the account" }));
  expect(
    screen.getByText(
      "Delete the account and all its data? You cannot undo this.",
    ),
  ).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: "Delete the account" }));
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Account page", () => {
  it("Data of the account", () => {
    renderAccount();

    expect(screen.getByText("Name: Demo customer")).toBeDefined();
    expect(screen.getByText("Email: customer@demo.example")).toBeDefined();
  });

  it("Customer deletes the account", async () => {
    renderAccount();
    getQueryClient().setQueryData(["vacancies"], ["Backend developer"]);
    confirmDeletion();

    await waitFor(() => expect(endSession).toHaveBeenCalledTimes(1));
    expect(deleteAccount).toHaveBeenCalledTimes(1);
    expect(vi.mocked(deleteAccount).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(endSession).mock.invocationCallOrder[0],
    );
    expect(getQueryClient().getQueryData(["vacancies"])).toBeUndefined();
  });

  it("Account is not deleted after an error", async () => {
    vi.mocked(deleteAccount).mockRejectedValueOnce(networkError());
    renderAccount();
    confirmDeletion();

    expect((await screen.findByRole("alert")).textContent).toBe(
      NETWORK_ERROR_TEXT,
    );
    expect(endSession).not.toHaveBeenCalled();
  });
});
