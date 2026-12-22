import { safeRedirectPath } from "@repo/shared";
import { paths } from "@/lib/routes";

/**
 * The page to open after the sign-in: `next` when it is a path of this app, else the vacancies.
 * `next` is outside data (SEC-03.7) (openspec change 261222-0651, PA8).
 */
export function signInTarget(next: unknown): string {
  const path = typeof next === "string" ? safeRedirectPath(next) : paths.home;
  return path === paths.home ? paths.vacancies : path;
}
