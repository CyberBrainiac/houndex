// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { demoStore, resetDemoStore } from "@/lib/demo/demo-store";
import { renderFeature } from "@/test/feature-test-utils";
import { R1 } from "@/test/search-request-test-data";
import { EditSearchRequest } from "./edit-search-request";

// Unit tests of change 261222-0653. Names come from
// openspec/specs/search-request-pages/spec.md.

beforeEach(() => {
  resetDemoStore({ searchRequests: [R1] });
});

afterEach(() => {
  cleanup();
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
    expect(demoStore().searchRequests).toEqual([
      { ...R1, excludeWords: ["lead"] },
    ]);
    expect(screen.queryByLabelText("Keywords")).toBeNull();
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
