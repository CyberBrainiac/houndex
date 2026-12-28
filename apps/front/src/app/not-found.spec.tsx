// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import NotFound from "./not-found";

// Unit test of change 261203-1042. The names come from
// openspec/specs/front-error-ui/spec.md.

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Not found page", () => {
  it("Unknown page", () => {
    render(<NotFound />);

    expect(
      screen.getByRole("heading", { name: "This page does not exist." }),
    ).toBeDefined();
    expect(
      screen
        .getByRole("link", { name: "Go to the home page" })
        .getAttribute("href"),
    ).toBe("/");
    expect(console.warn).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });
});

// Unit test of change 261222-1403. The names come from
// openspec/specs/front-design/spec.md.
describe("Dog pictures of the error screens", () => {
  it("Picture of the not found page", () => {
    const { container } = render(<NotFound />);

    const picture = container.querySelector("img");
    expect(picture?.getAttribute("src")).toBe(
      "/illustrations/sad-dog-not-found.webp",
    );
    expect(picture?.getAttribute("alt")).toBe("");
  });
});
