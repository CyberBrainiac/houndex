import { expect, test } from "@playwright/test";
import { signInAsCustomer } from "./demo-session";

// Journey tests of the changes 261222-0654 and 261222-0655. Names come from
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
