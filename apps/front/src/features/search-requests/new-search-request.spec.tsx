// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { demoStore, resetDemoStore } from "@/lib/demo/demo-store";
import {
  NETWORK_ERROR_TEXT,
  networkError,
  renderFeature,
} from "@/test/feature-test-utils";
import { LIMIT_TEXT, R1, R2 } from "@/test/search-request-test-data";
import { NewSearchRequest } from "./new-search-request";
import { createSearchRequest } from "./search-requests.api";

// Unit tests of change 261222-0653. Names come from
// openspec/specs/search-request-pages/spec.md.

vi.mock("./search-requests.api", { spy: true });

beforeEach(() => {
  resetDemoStore({ searchRequests: [R1] });
});

afterEach(() => {
  cleanup();
});

async function write(label: string, value: string) {
  fireEvent.change(await screen.findByLabelText(label), { target: { value } });
}

function save() {
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
}

describe("New search request", () => {
  it("Customer creates a search request", async () => {
    renderFeature(<NewSearchRequest />);
    await write("Keywords", "qa");
    await write("Minimum salary, USD", "1500");
    save();

    expect((await screen.findByRole("status")).textContent).toBe(
      "The search request is saved.",
    );
    expect(demoStore().searchRequests).toEqual([R1, R2]);
    expect(screen.queryByLabelText("Keywords")).toBeNull();
    expect(
      screen
        .getByRole("link", { name: "Open search requests" })
        .getAttribute("href"),
    ).toBe("/search-requests");
  });

  it("First search request shows the happy dog", async () => {
    resetDemoStore({ searchRequests: [] });
    const { container } = renderFeature(<NewSearchRequest />);
    await write("Keywords", "qa");
    save();

    await screen.findByRole("status");
    expect(container.querySelector("img")?.getAttribute("src")).toBe(
      "/illustrations/happy-dog-saved.webp",
    );
  });

  it("Form at the limit", async () => {
    resetDemoStore({ searchRequests: [R1, R2] });
    renderFeature(<NewSearchRequest />);

    expect(await screen.findByText(LIMIT_TEXT)).toBeDefined();
    expect(screen.queryByLabelText("Keywords")).toBeNull();
  });

  it("Save fails", async () => {
    vi.mocked(createSearchRequest).mockRejectedValueOnce(networkError());
    renderFeature(<NewSearchRequest />);
    await write("Keywords", "qa");
    save();

    expect((await screen.findByRole("alert")).textContent).toBe(
      NETWORK_ERROR_TEXT,
    );
    expect(screen.getByLabelText<HTMLTextAreaElement>("Keywords").value).toBe(
      "qa",
    );
  });
});
