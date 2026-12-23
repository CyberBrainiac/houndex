import { expect, test } from "@playwright/test";
import { signInAsCustomer } from "./demo-session";

// Journey tests of the changes 261222-0654, 261222-0655 and 261223-0746. Names come from
// openspec/specs/vacancy-pages/spec.md.

test.describe("Filter form", () => {
  test("Customer applies a filter (journey)", async ({ page }) => {
    await signInAsCustomer(page, "/vacancies");
    const status = page.getByLabel("Status", { exact: true });

    await status.selectOption({ label: "Applied" });
    await page.getByRole("button", { name: "Apply filters" }).click();
    await page.waitForURL(/status=applied/);
    await expect(status).toHaveValue("applied");

    await page.goBack();
    await page.waitForURL((url) => url.search === "");
    await expect(status).toHaveValue("");
  });
});

test.describe("Button that hides a vacancy", () => {
  test("Status of the page shows in the feed (journey)", async ({ page }) => {
    await signInAsCustomer(page, "/vacancies");
    const firstCard = page.getByRole("article").first();
    await firstCard.getByRole("heading").getByRole("link").click();
    await page.waitForURL(/\/vacancies\/\d+$/);

    const status = page.getByLabel("Status", { exact: true });
    await status.selectOption({ label: "Tech interview" });
    await expect(status).toBeEnabled();
    await expect(status).toHaveValue("tech_interview");
    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Vacancies" })
      .click();

    await expect(firstCard).toContainText("Status: Tech interview");
  });
});
