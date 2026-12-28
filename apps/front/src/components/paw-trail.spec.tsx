// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { PawTrail } from "./paw-trail";

// Unit test of change 261222-1403. Names come from
// openspec/specs/front-design/spec.md.

describe("Success trail", () => {
  it("Trail plays after a save", () => {
    const { container, rerender } = render(<PawTrail play />);
    const playing = () => container.querySelectorAll("svg.animate-paw-stamp");

    expect(container.querySelectorAll("svg")).toHaveLength(5);
    expect(playing()).toHaveLength(5);
    expect(container.firstElementChild?.getAttribute("aria-hidden")).toBe(
      "true",
    );

    rerender(<PawTrail play={false} />);

    expect(container.querySelectorAll("svg")).toHaveLength(5);
    expect(playing()).toHaveLength(0);
  });
});
