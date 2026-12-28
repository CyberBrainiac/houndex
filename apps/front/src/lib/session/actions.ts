"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { paths } from "@/lib/routes";
import { isDevSessionOn, SESSION_COOKIE } from "./session";
import { signInTarget } from "./sign-in-target";

// Both actions work with no session: one starts it, and one deletes a cookie of the caller only
// (SEC-01.7) (openspec changes 261222-0651, PA6, PA9; 261223-1514, DS7).

/**
 * Starts the session of the developer, then opens the page of the field `next`. It checks the
 * same conditions as the button: a client can call an action with no button.
 */
export async function startDevSession(formData: FormData): Promise<void> {
  const token = process.env.DEV_ADMIN_TOKEN;
  if (!isDevSessionOn() || !token) redirect(paths.signIn);
  // No maxAge: the cookie ends with the browser session.
  (await cookies()).set({
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
  });
  redirect(signInTarget(formData.get("next")));
}

/** Deletes the session, then opens the home page. */
export async function endSession(): Promise<void> {
  // A browser deletes a `__Host-` cookie only with `secure` and the path `/`.
  (await cookies()).delete({ name: SESSION_COOKIE, secure: true, path: "/" });
  redirect(paths.home);
}
