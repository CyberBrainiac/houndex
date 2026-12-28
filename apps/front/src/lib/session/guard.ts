import "server-only";
import { notFound, redirect } from "next/navigation";
import { paths } from "@/lib/routes";
import { getSession, type Session } from "./session";

// The guards of the protected pages (openspec change 261222-0651, PA3, PA4).
// A page calls its guard first. A check in a layout can miss a visit (SEC-01.6).

/** Gives the session, or opens the sign-in page. `path` is the address to open after the sign-in. */
export async function requireSession(path: string): Promise<Session> {
  const session = await getSession();
  if (!session) redirect(`${paths.signIn}?next=${encodeURIComponent(path)}`);
  return session;
}

/** As `requireSession()`. A person with no role `admin` sees the not found page (SEC-01.4). */
export async function requireAdmin(path: string): Promise<Session> {
  const session = await requireSession(path);
  if (!session.roles.includes("admin")) notFound();
  return session;
}
