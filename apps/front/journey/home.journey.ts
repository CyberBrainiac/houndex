import { expect, test, type Page } from "@playwright/test";

// Journey tests of change 261223-1353. Names come from
// openspec/changes/261223-1353-home-page-layout/specs/front-pages/spec.md.

const SCREENS = [
  { width: 1280, visible: 5 },
  { width: 834, visible: 4 },
  { width: 390, visible: 3 },
];

const cards = (page: Page) =>
  page.getByLabel("Benefits of Houndex").locator("li");

/** The left and the right edge of each visible card, from left to right. */
async function visibleCards(page: Page): Promise<[number, number][]> {
  const edges = await cards(page).evaluateAll((elements) =>
    elements
      .filter((element) => getComputedStyle(element).visibility === "visible")
      .map((element): [number, number] => {
        const { left, right } = element.getBoundingClientRect();
        return [left, right];
      }),
  );
  return edges.sort(([a], [b]) => a - b);
}

test.describe("Home page on each screen", () => {
  test("No horizontal scroll (journey)", async ({ page }) => {
    for (const { width } of SCREENS) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
  });

  test("Last part is centered (journey)", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    const part = page.locator("section", {
      has: page.getByRole("heading", { name: "Houndex is free." }),
    });

    const centers = await Promise.all(
      [
        part,
        part.getByRole("heading"),
        part.getByText("There is no paid plan."),
        part.getByRole("link", { name: "Sign in" }),
      ].map(async (element) => {
        const box = await element.boundingBox();
        if (!box) throw new Error("The element is not visible");
        return box.x + box.width / 2;
      }),
    );
    for (const center of centers) {
      expect(Math.abs(center - centers[0])).toBeLessThan(1);
    }
  });
});

test.describe("Carousel", () => {
  test("Number of visible cards (journey)", async ({ page }) => {
    for (const { width, visible } of SCREENS) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");

      const edges = await visibleCards(page);
      expect(edges).toHaveLength(visible);
      const [first, ...whole] = edges;
      const last = whole.pop()!;
      // The screen cuts the first and the last card only.
      expect(first[0]).toBeLessThan(0);
      expect(first[1]).toBeGreaterThan(0);
      expect(last[0]).toBeLessThan(width);
      expect(last[1]).toBeGreaterThan(width);
      for (const [left, right] of whole) {
        expect(left).toBeGreaterThanOrEqual(0);
        expect(right).toBeLessThanOrEqual(width);
      }
    }
  });

  test("Cards outside the screen are hidden (journey)", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto("/");

    await expect(cards(page)).toHaveCount(7);
    expect(await visibleCards(page)).toHaveLength(3);
  });

  test("Reduced motion of the carousel (journey)", async ({ page }) => {
    const duration = () =>
      cards(page)
        .first()
        .evaluate((element) => getComputedStyle(element).transitionProperty);
    await page.goto("/");
    expect(await duration()).toContain("translate");

    await page.emulateMedia({ reducedMotion: "reduce" });

    expect(await duration()).toBe("none");
  });
});
