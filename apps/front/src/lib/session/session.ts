import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";

// The person who uses the app (openspec change 261222-0651, PA2, PA5-PA7).
// The sign-in change replaces the body of getSession() only.

export interface Session {
  id: string;
  name: string;
  email: string;
  roles: string[];
}

export const DEMO_COOKIE = "__Host-demo-session";

/**
 * The demo sessions by the value of the cookie. Anybody can write this cookie, so it opens only
 * pages with demo data. A Map: the value is outside data (SEC-03.13).
 */
export const DEMO_SESSIONS: ReadonlyMap<string, Session> = new Map([
  [
    "customer",
    {
      id: "demo-customer",
      name: "Demo customer",
      email: "customer@demo.example",
      roles: [],
    },
  ],
  [
    "admin",
    {
      id: "demo-admin",
      name: "Demo admin",
      email: "admin@demo.example",
      roles: ["admin"],
    },
  ],
]);

/** True when the server has `DEMO_MODE=true`. With no value, no person has a session. */
export function isDemoMode(): boolean {
  return process.env.DEMO_MODE === "true";
}

/** The session of the request, or `null`. `cache()` gives one read for each page render. */
export const getSession = cache(async (): Promise<Session | null> => {
  if (!isDemoMode()) return null;
  const value = (await cookies()).get(DEMO_COOKIE)?.value;
  return DEMO_SESSIONS.get(value ?? "") ?? null;
});
