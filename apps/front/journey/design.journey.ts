import { expect, test } from "@playwright/test";

// Journey tests of change 261222-1403. Names come from
// openspec/specs/front-design/spec.md.

test.describe("Text and focus", () => {
  test("Text is in Geist (journey)", async ({ page }) => {
    await page.goto("/unknown-page");

    const family = await page.evaluate(
      () => getComputedStyle(document.body).fontFamily,
    );
    expect(family).toMatch(/^"?Geist/);
  });

  test("Focus ring of a link (journey)", async ({ page }) => {
    await page.goto("/unknown-page");
    const link = page.getByRole("link", { name: "Go to the home page" });
    // The page has links before it when it has a header.
    for (let i = 0; i < 10; i += 1) {
      await page.keyboard.press("Tab");
      if (await link.evaluate((el) => el === document.activeElement)) break;
    }

    await expect(link).toBeFocused();
    await expect(link).toHaveCSS("outline-style", "solid");
    await expect(link).toHaveCSS("outline-width", "2px");
    await expect(link).toHaveCSS("outline-offset", "2px");
  });
});

test.describe("Reduced motion", () => {
  test("Prints stay still (journey)", async ({ page }) => {
    const animations = () =>
      page.evaluate(() =>
        ["animate-paw-press", "animate-paw-stamp"].map((name) => {
          const element = document.createElement("div");
          element.className = name;
          document.body.append(element);
          const { animationName } = getComputedStyle(element);
          element.remove();
          return animationName;
        }),
      );
    await page.goto("/unknown-page");
    expect(await animations()).toEqual(["paw-press", "paw-stamp"]);

    await page.emulateMedia({ reducedMotion: "reduce" });

    expect(await animations()).toEqual(["none", "none"]);
  });
});
