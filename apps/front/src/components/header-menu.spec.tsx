// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { HeaderMenu } from "./header-menu";

// Unit tests of change 261223-1352. Names come from
// openspec/changes/261223-1352-site-header/specs/front-pages/spec.md.

const panel = () => screen.queryByText("Text of the panel");

function renderMenu() {
  render(
    <>
      <HeaderMenu label="Menu" openLabel="Close">
        <p>Text of the panel</p>
        {/* jsdom has no navigation, so the test link stays on the page. */}
        <a href="#settings">Settings</a>
      </HeaderMenu>
      <main>Page</main>
    </>,
  );
}

function openMenu() {
  renderMenu();
  fireEvent.click(screen.getByRole("button", { name: "Menu" }));
  expect(panel()).not.toBeNull();
}

afterEach(() => {
  cleanup();
});

describe("Open and close of a header menu", () => {
  it("Button opens and closes the panel", () => {
    renderMenu();
    const button = screen.getByRole("button", { name: "Menu" });
    expect(panel()).toBeNull();

    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(button.textContent).toBe("Close");
    expect(panel()).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(panel()).toBeNull();
  });

  it("Escape closes the panel", () => {
    openMenu();

    fireEvent.keyDown(document.body, { key: "Escape" });

    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Menu" }),
    );
  });

  it("Click outside closes the panel", () => {
    openMenu();

    fireEvent.pointerDown(screen.getByText("Text of the panel"));
    expect(panel()).not.toBeNull();

    fireEvent.pointerDown(screen.getByRole("main"));
    expect(panel()).toBeNull();
  });

  it("Link of the panel closes the panel", () => {
    openMenu();

    fireEvent.click(screen.getByRole("link", { name: "Settings" }));

    expect(panel()).toBeNull();
  });
});
