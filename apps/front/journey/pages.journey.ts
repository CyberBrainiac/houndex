import { expect, test } from "@playwright/test";
import { signInAsCustomer } from "./session";

// Journey tests of the changes 261222-0652 and 261223-1514. Names come from
// openspec/specs/front-pages/spec.md.

test.describe("Title and heading of each page", () => {
  test("Title in the browser tab (journey)", async ({ page }) => {
    await page.goto("/privacy");
    await expect(page).toHaveTitle("Privacy policy | Houndex");

    await page.goto("/");
    await expect(page).toHaveTitle("Houndex");
  });
});

test.describe("Guard of each protected page", () => {
  test("Session of the back app opens a page (journey)", async ({ page }) => {
    await signInAsCustomer(page, "/vacancies/5");

    expect(new URL(page.url()).pathname).toBe("/vacancies/5");
  });

  test("Refused visit gets a redirect status (SEC-01.6) (journey)", async ({
    request,
  }) => {
    const response = await request.get("/vacancies", { maxRedirects: 0 });

    expect(response.status()).toBe(307);
    expect(response.headers().location).toBe("/sign-in?next=%2Fvacancies");
  });

  test("Sign-out closes the protected pages (SEC-01.6) (journey)", async ({
    page,
  }) => {
    await signInAsCustomer(page, "/vacancies");

    await page.getByRole("button", { name: "Account" }).click();
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.waitForURL("**/");
    await expect(
      page.getByRole("main").getByRole("link", { name: "Sign in" }).first(),
    ).toBeVisible();
    await page.goBack();

    await expect(
      page.getByRole("heading", { name: "Sign in to Houndex" }),
    ).toBeVisible();
  });
});

test.describe("Pages of errors have no header", () => {
  test("Not found page of a protected address has no header (journey)", async ({
    page,
  }) => {
    await signInAsCustomer(page, "/vacancies");

    const response = await page.goto("/vacancies/abc");

    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { name: "This page does not exist." }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Go to the home page" }),
    ).toBeVisible();
    await expect(page.getByRole("banner")).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(0);
  });
});
