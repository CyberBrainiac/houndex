import { expect, test, type Page } from "@playwright/test";

// Journey tests of change 261222-0652. Names come from
// openspec/specs/front-pages/spec.md.

async function signInAsCustomer(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await page
    .getByRole("button", { name: "Continue as a demo customer" })
    .click();
  await page.waitForURL(`**${path}`);
}

test.describe("Title and heading of each page", () => {
  test("Title in the browser tab (journey)", async ({ page }) => {
    await page.goto("/privacy");
    await expect(page).toHaveTitle("Privacy policy | Houndex");

    await page.goto("/");
    await expect(page).toHaveTitle("Houndex");
  });
});

test.describe("Guard of each protected page", () => {
  test("Sign-in opens the page of the first visit (journey)", async ({
    page,
  }) => {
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

    await page.getByRole("button", { name: "Sign out" }).click();
    await page.waitForURL("**/");
    await expect(
      page.getByRole("main").getByRole("link", { name: "Sign in" }),
    ).toBeVisible();
    await page.goBack();

    await expect(
      page.getByRole("heading", { name: "Sign in to Houndex" }),
    ).toBeVisible();
  });
});

test.describe("Pages of errors keep the navigation", () => {
  test("Not found page keeps the navigation (journey)", async ({ page }) => {
    await signInAsCustomer(page, "/vacancies");

    const response = await page.goto("/vacancies/abc");

    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { name: "This page does not exist." }),
    ).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
  });
});
