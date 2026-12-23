import { expect, test } from "@playwright/test";
import { signInAsCustomer } from "./demo-session";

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

// Change 261223-1453.
test.describe("Tokens of the design template", () => {
  test("Colors follow the theme of the system (journey)", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/unknown-page");
    const body = page.locator("body");
    await expect(body).toHaveCSS("background-color", "rgb(255, 255, 255)");

    await page.emulateMedia({ colorScheme: "dark" });
    await expect(body).toHaveCSS("background-color", "rgb(21, 17, 15)");
  });
});

test.describe("Shapes of the controls", () => {
  test("Fields and buttons are round (journey)", async ({ page }) => {
    await signInAsCustomer(page, "/search-requests/new");
    const main = page.getByRole("main");

    await expect(main.getByRole("textbox").first()).toHaveCSS(
      "border-radius",
      "16px",
    );
    const action = main.locator("button:has(svg)").first();
    const [radius, height] = await action.evaluate((element) => [
      Number.parseFloat(getComputedStyle(element).borderTopLeftRadius),
      element.getBoundingClientRect().height,
    ]);
    expect(radius).toBeGreaterThanOrEqual(height / 2);
  });
});
