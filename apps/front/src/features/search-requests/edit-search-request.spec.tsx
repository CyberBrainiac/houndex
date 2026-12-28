// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { renderFeature, startMockBackApp } from "@/test/feature-test-utils";
import { failure, type MockBackApp } from "@/test/mock-back-app";
import { R1 } from "@/test/search-request-test-data";
import { EditSearchRequest } from "./edit-search-request";

// Unit tests of the changes 261222-0653 and 261223-1515. Names come from
// openspec/specs/search-request-pages/spec.md.

let backApp: MockBackApp;

beforeEach(() => {
  backApp = startMockBackApp({ searchRequests: [R1] });
  // The log of a failed call is checked in api-log.spec.ts.
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Edit of a search request", () => {
  it("Customer edits a search request", async () => {
    renderFeature(<EditSearchRequest id={1} />);
    const words =
      await screen.findByLabelText<HTMLTextAreaElement>("Excluded words");
    expect(words.value).toBe("senior");
    fireEvent.change(words, { target: { value: "lead" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect((await screen.findByRole("status")).textContent).toBe(
      "The search request is saved.",
    );
    expect(backApp.data.searchRequests).toEqual([
      { ...R1, excludeWords: ["lead"] },
    ]);
    expect(screen.queryByLabelText("Keywords")).toBeNull();
  });

  it("Edit keeps the site filters", async () => {
    renderFeature(<EditSearchRequest id={1} />);
    fireEvent.change(await screen.findByLabelText("Keywords"), {
      target: { value: "vue" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await screen.findByRole("status");

    expect(
      backApp.requests.filter(({ method }) => method === "PUT"),
    ).toMatchObject([
      {
        path: "/search-requests/1",
        body: {
          keywords: ["vue"],
          excludeWords: ["senior"],
          minSalaryUsd: null,
          siteFilters: [{ site: "djinni", name: "exp_level", value: "2y" }],
        },
      },
    ]);
  });

  it("Unknown search request", async () => {
    renderFeature(<EditSearchRequest id={99} />);

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Search request 99 not found",
    );
    expect(screen.queryByLabelText("Keywords")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("Requests of the search request pages", () => {
  it("Search request of another customer (SEC-01.2)", async () => {
    backApp.answer(
      "GET /search-requests/7",
      failure(404, "RESOURCE_NOT_FOUND", "Search request 7 not found"),
    );
    renderFeature(<EditSearchRequest id={7} />);

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Search request 7 not found",
    );
    expect(screen.queryByLabelText("Keywords")).toBeNull();
  });
});
