import "server-only";
import type { Account } from "@repo/shared";
import { cookies, headers } from "next/headers";
import { isIP } from "node:net";
import { cache } from "react";
import { api, ApiError } from "@/lib/api";

// The person who uses the app (openspec changes 261222-0651, PA2, PA7; 261223-1514, DS5-DS7).
// The sign-in change keeps the cookie name and these functions, without isDevSessionOn().

export interface Session {
  id: string;
  name: string;
  email: string;
  roles: string[];
}

export const SESSION_COOKIE = "__Host-session";

/** The value is outside data: another character could add a second cookie or header (SEC-03.13). */
const COOKIE_VALUE = /^[A-Za-z0-9_-]{1,200}$/;

/** A page waits for the answer, so it needs a short limit. */
const SESSION_TIMEOUT_MS = 5_000;

/** True in development with DEV_ADMIN_TOKEN: the sign-in page then has the button of the developer. */
export function isDevSessionOn(): boolean {
  return (
    process.env.NODE_ENV === "development" &&
    Boolean(process.env.DEV_ADMIN_TOKEN)
  );
}

/**
 * `X-Forwarded-For` of the page request, so the rate limit of the back app counts the customer and
 * not the front server (SEC-09.8). Caddy sets it to one address. Another value did not come through
 * Caddy and is not sent (openspec change 261226-1419, IA3, IA4).
 */
async function clientIpHeader(): Promise<Record<string, string>> {
  const address = (await headers()).get("X-Forwarded-For") ?? "";
  return isIP(address) ? { "X-Forwarded-For": address } : {};
}

/**
 * The session of the request from the back app, or `null`. Another error than `401` rejects: a
 * stopped back app is not a sign-out. `cache()` gives one request for each page render.
 */
export const getSession = cache(async (): Promise<Session | null> => {
  const value = (await cookies()).get(SESSION_COOKIE)?.value ?? "";
  if (!COOKIE_VALUE.test(value)) return null;
  try {
    const { id, name, email, roles } = await api.get<Account>("/me", {
      headers: {
        Cookie: `${SESSION_COOKIE}=${value}`,
        ...(await clientIpHeader()),
      },
      retry: false,
      timeoutMs: SESSION_TIMEOUT_MS,
    });
    return { id, name, email, roles };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
});

/** As `getSession()`, but `null` after an error of the call. For the parts that need no session. */
export async function getOptionalSession(): Promise<Session | null> {
  try {
    return await getSession();
  } catch (error) {
    // Next.js throws its own errors in cookies(): they must pass.
    if (error instanceof ApiError) return null;
    throw error;
  }
}
