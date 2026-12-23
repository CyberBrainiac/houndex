// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import {
  NETWORK_ERROR_TEXT,
  networkError,
  renderFeature,
  startMockBackApp,
} from "@/test/feature-test-utils";
import type { MockBackApp } from "@/test/mock-back-app";
import { LIMIT_TEXT, R1, R2 } from "@/test/search-request-test-data";
import { SearchRequestList } from "./search-request-list";
import { deleteSearchRequest, listSearchRequests } from "./search-requests.api";

// Unit tests of the changes 261222-0653 and 261223-1515. Names come from
// openspec/specs/search-request-pages/spec.md.

vi.mock("./search-requests.api", { spy: true });

let backApp: MockBackApp;

beforeEach(() => {
  backApp = startMockBackApp({ searchRequests: [R1] });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function createLink() {
  return screen.queryByRole("link", { name: "Create a search request" });
}

describe("List of search requests", () => {
  it("One search request", async () => {
    renderFeature(<SearchRequestList />);

    const item = await screen.findByRole("listitem");
    for (const word of ["react", "next.js", "senior"]) {
      expect(item.textContent).toContain(word);
    }
    expect(
      within(item).getByRole("link", { name: "Edit" }).getAttribute("href"),
    ).toBe("/search-requests/1");
    expect(createLink()?.getAttribute("href")).toBe("/search-requests/new");
  });

  it("Limit of search requests", async () => {
    startMockBackApp({ searchRequests: [R1, R2] });
    renderFeature(<SearchRequestList />);

    expect(await screen.findByText(LIMIT_TEXT)).toBeDefined();
    expect(createLink()).toBeNull();
  });

  it("No search request", async () => {
    startMockBackApp({ searchRequests: [] });
    renderFeature(<SearchRequestList />);

    expect(
      await screen.findByText(
        "You have no search requests. Create one, and Houndex finds the vacancies for it.",
      ),
    ).toBeDefined();
    expect(createLink()).not.toBeNull();
  });

  it("List does not load", async () => {
    vi.mocked(listSearchRequests).mockRejectedValueOnce(networkError());
    renderFeature(<SearchRequestList />);

    expect((await screen.findByRole("alert")).textContent).toContain(
      NETWORK_ERROR_TEXT,
    );
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("listitem")).toBeDefined();
  });
});

async function confirmDeletion() {
  fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
  expect(screen.getByText("Delete this search request?")).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
}

describe("Deletion of a search request", () => {
  it("Customer deletes a search request", async () => {
    renderFeature(<SearchRequestList />);
    await confirmDeletion();

    await waitFor(() => expect(screen.queryByRole("listitem")).toBeNull());
    expect(backApp.data.searchRequests).toEqual([]);
  });

  it("Deletion fails", async () => {
    vi.mocked(deleteSearchRequest).mockRejectedValueOnce(networkError());
    renderFeature(<SearchRequestList />);
    await confirmDeletion();

    expect((await screen.findByRole("alert")).textContent).toBe(
      NETWORK_ERROR_TEXT,
    );
    expect(screen.getByRole("listitem").textContent).toContain("react");
  });
});

describe("Requests of the search request pages", () => {
  it("Deletion sends one request", async () => {
    renderFeature(<SearchRequestList />);
    await confirmDeletion();
    await waitFor(() => expect(screen.queryByRole("listitem")).toBeNull());

    expect(
      backApp.requests
        .filter(({ method }) => method === "DELETE")
        .map(({ path }) => path),
    ).toEqual(["/search-requests/1"]);
  });
});
