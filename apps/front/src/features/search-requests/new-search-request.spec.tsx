// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from "@testing-library/react";
import {
  NETWORK_ERROR_TEXT,
  networkError,
  renderFeature,
  startMockBackApp,
} from "@/test/feature-test-utils";
import { failure, type MockBackApp } from "@/test/mock-back-app";
import { LIMIT_TEXT, R1, R2 } from "@/test/search-request-test-data";
import { NewSearchRequest } from "./new-search-request";
import { createSearchRequest } from "./search-requests.api";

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
    expect(backApp.data.searchRequests).toEqual([R1, R2]);
    expect(screen.queryByLabelText("Keywords")).toBeNull();
    expect(
      screen
        .getByRole("link", { name: "Open search requests" })
        .getAttribute("href"),
    ).toBe("/search-requests");
  });

  it("First search request shows the happy dog", async () => {
    startMockBackApp({ searchRequests: [] });
    const { container } = renderFeature(<NewSearchRequest />);
    await write("Keywords", "qa");
    save();

    await screen.findByRole("status");
    expect(container.querySelector("img")?.getAttribute("src")).toBe(
      "/illustrations/happy-dog-saved.webp",
    );
  });

  it("Form at the limit", async () => {
    startMockBackApp({ searchRequests: [R1, R2] });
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

describe("Requests of the search request pages", () => {
  it("Save sends the new search request", async () => {
    renderFeature(<NewSearchRequest />);
    await write("Keywords", "NestJS");
    await write("Excluded words", "senior");
    await write("Minimum salary, USD", "1500");
    save();
    await screen.findByRole("status");

    const posts = backApp.requests.filter(({ method }) => method === "POST");
    expect(posts).toHaveLength(1);
    expect(posts[0]).toMatchObject({
      path: "/search-requests",
      body: {
        keywords: ["NestJS"],
        excludeWords: ["senior"],
        minSalaryUsd: 1500,
        siteFilters: [],
      },
    });
  });

  it("Back app refuses the save", async () => {
    // The log of a failed call is checked in api-log.spec.ts.
    vi.spyOn(console, "warn").mockImplementationOnce(() => {});
    backApp.answer(
      "POST /search-requests",
      failure(400, "BAD_REQUEST", LIMIT_TEXT),
    );
    renderFeature(<NewSearchRequest />);
    await write("Keywords", "qa");
    save();

    expect((await screen.findByRole("alert")).textContent).toBe(LIMIT_TEXT);
    expect(screen.getByLabelText<HTMLTextAreaElement>("Keywords").value).toBe(
      "qa",
    );
  });
});
