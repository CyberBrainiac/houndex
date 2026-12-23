// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Carousel } from "./carousel";

// Unit tests of change 261223-1353. Names come from
// openspec/changes/261223-1353-home-page-layout/specs/front-pages/spec.md.

const ITEMS = [1, 2, 3, 4, 5, 6, 7].map((n) => ({
  title: `Card ${n}`,
  text: `Text ${n}`,
}));

/** The title of the card in the first whole place. */
const firstWhole = () =>
  screen
    .getAllByRole("listitem")
    .find((card) => card.style.getPropertyValue("--slot") === "1")
    ?.querySelector("h3")?.textContent;

function swipe(from: number, to: number) {
  const list = screen.getByRole("list");
  fireEvent.pointerDown(list, { pointerType: "touch", clientX: from });
  fireEvent.pointerUp(list, { pointerType: "touch", clientX: to });
}

beforeEach(() => {
  render(
    <Carousel label="Benefits of Houndex" itemName="benefit" items={ITEMS} />,
  );
  expect(firstWhole()).toBe("Card 1");
});

afterEach(() => {
  cleanup();
});

describe("Carousel", () => {
  it("Next arrow moves the cards", () => {
    fireEvent.click(screen.getByRole("button", { name: "Next benefit" }));

    expect(firstWhole()).toBe("Card 2");
    expect(screen.getByRole("status").textContent).toBe("Benefit 2 of 7");
  });

  it("Previous arrow goes around the start", () => {
    fireEvent.click(screen.getByRole("button", { name: "Previous benefit" }));

    expect(firstWhole()).toBe("Card 7");
  });

  it("Swipe moves the cards", () => {
    swipe(300, 200);
    expect(firstWhole()).toBe("Card 2");

    swipe(200, 300);
    expect(firstWhole()).toBe("Card 1");
  });
});
