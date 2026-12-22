"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { paths } from "@/lib/routes";
import { DEMO_COOKIE, DEMO_SESSIONS, isDemoMode } from "./session";
import { signInTarget } from "./sign-in-target";

// Both actions work with no session: one starts it, and one deletes a cookie of the caller only
// (SEC-01.7) (openspec change 261222-0651, PA5, PA6, PA9).

/** Starts the demo session of the field `role`, then opens the page of the field `next`. */
export async function startDemoSession(formData: FormData): Promise<void> {
  const role = formData.get("role");
  if (!isDemoMode() || typeof role !== "string" || !DEMO_SESSIONS.has(role)) {
    redirect(paths.signIn);
  }
  // No maxAge: the cookie ends with the browser session.
  (await cookies()).set({
    name: DEMO_COOKIE,
    value: role,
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
  (await cookies()).delete({ name: DEMO_COOKIE, secure: true, path: "/" });
  redirect(paths.home);
}
