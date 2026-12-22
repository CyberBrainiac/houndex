export type RouteAccess = "public" | "customer" | "admin";

/**
 * The access level of each page. A page with no row fails routes.spec.ts, so no page is open by
 * accident (SEC-01.3) (openspec change 261222-0651, PA1).
 */
export const ROUTE_ACCESS: Readonly<Record<string, RouteAccess>> = {
  "/": "public",
  "/sign-in": "public",
};

/** The addresses of the pages. Links, redirects and tests use them. */
export const paths = {
  home: "/",
  signIn: "/sign-in",
  vacancies: "/vacancies",
};
