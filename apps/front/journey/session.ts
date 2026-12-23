import { randomUUID } from "node:crypto";
import type { Page } from "@playwright/test";

/**
 * Opens the page as a customer of the mock back app. Each call makes a new session, so each test
 * has its own data (openspec change 261223-1514, DS9).
 */
export async function signInAsCustomer(
  page: Page,
  path: string,
): Promise<void> {
  await page.context().addCookies([
    {
      name: "__Host-session",
      value: randomUUID(),
      // Chromium refuses a `__Host-` cookie for an http address here, but it sends the cookie to
      // http://localhost (all ports).
      url: "https://localhost",
      httpOnly: true,
      secure: true,
      sameSite: "Lax",
    },
  ]);
  await page.goto(path);
}
