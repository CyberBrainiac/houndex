// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ConfirmButton } from "./confirm-button";

// Unit tests of change 261222-0653. Names come from
// openspec/specs/front-demo-data/spec.md.

const QUESTION = "Delete this search request?";

function renderButton() {
  const onConfirm = vi.fn();
  render(
    <ConfirmButton
      label="Delete"
      question={QUESTION}
      confirmLabel="Delete"
      onConfirm={onConfirm}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
  return onConfirm;
}

afterEach(() => {
  cleanup();
});

describe("Second question before a delete", () => {
  it("First click asks the question", () => {
    const onConfirm = renderButton();

    expect(screen.getByText(QUESTION)).toBeDefined();
    expect(screen.getByRole("button", { name: "Keep" })).toBeDefined();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("Second click confirms", () => {
    const onConfirm = renderButton();

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("Keep closes the question", () => {
    const onConfirm = renderButton();

    fireEvent.click(screen.getByRole("button", { name: "Keep" }));

    expect(screen.queryByText(QUESTION)).toBeNull();
    expect(
      screen.getAllByRole("button").map((button) => button.textContent),
    ).toEqual(["Delete"]);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
