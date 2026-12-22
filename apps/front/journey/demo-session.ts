import type { Page } from "@playwright/test";

/** Opens the protected page and starts the demo session of a customer. */
export async function signInAsCustomer(
  page: Page,
  path: string,
): Promise<void> {
  await page.goto(path);
  await page
    .getByRole("button", { name: "Continue as a demo customer" })
    .click();
  await page.waitForURL(`**${path}`);
}
