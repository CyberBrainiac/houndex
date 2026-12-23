import { expect, test } from "@playwright/test";
import { signInAsCustomer } from "./demo-session";

// Journey tests of change 261223-1352. Names come from
// openspec/changes/261223-1352-site-header/specs/front-pages/spec.md.

test.describe("Menu on a narrow screen", () => {
  test("Menu on a phone (journey)", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await signInAsCustomer(page, "/vacancies");
    const header = page.getByRole("banner");
    await expect(header.getByRole("button", { name: "Account" })).toBeHidden();

    await header.getByRole("button", { name: "Menu" }).click();

    for (const name of [
      "Vacancies",
      "Applications",
      "Search requests",
      "Settings",
    ]) {
      await expect(header.getByRole("link", { name })).toBeVisible();
    }
    await expect(
      header.getByRole("button", { name: "Sign out" }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(390);
  });

  test("Navigation on a tablet (journey)", async ({ page }) => {
    await page.setViewportSize({ width: 834, height: 1112 });
    await signInAsCustomer(page, "/vacancies");
    const header = page.getByRole("banner");

    await expect(
      header.getByRole("navigation", { name: "Main" }),
    ).toBeVisible();
    await expect(header.getByRole("button", { name: "Account" })).toBeVisible();
    await expect(header.getByRole("button", { name: "Menu" })).toBeHidden();
  });
});

test.describe("Fields of the session in the header", () => {
  test("Page has no ID of the session (SEC-02.5) (journey)", async ({
    page,
  }) => {
    await signInAsCustomer(page, "/vacancies");

    // The request has the cookie of the page.
    const html = await (await page.request.get("/vacancies")).text();

    expect(html).toContain("customer@demo.example");
    expect(html).not.toContain("demo-customer");
  });
});
