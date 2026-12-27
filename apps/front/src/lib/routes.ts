export type RouteAccess = "public" | "customer" | "admin";

/**
 * The access level of each page. A page with no row fails routes.spec.ts, so no page is open by
 * accident (SEC-01.3) (openspec change 261222-0651, PA1; the page list: 261222-0652, design.md §2).
 */
export const ROUTE_ACCESS: Readonly<Record<string, RouteAccess>> = {
  "/": "public",
  "/sign-in": "public",
  "/privacy": "public",
  "/terms": "public",
  "/unsubscribe": "public",
  "/vacancies": "customer",
  "/vacancies/[id]": "customer",
  "/applications": "customer",
  "/search-requests": "customer",
  "/search-requests/new": "customer",
  "/search-requests/[id]": "customer",
  "/settings": "customer",
  "/settings/notifications": "customer",
  "/settings/agent-access": "customer",
  "/admin/scrape-status": "admin",
};

/** The repository on GitHub. The footer and the home page link to it (openspec change 261223-1352, SH7). */
export const SOURCE_CODE_URL = "https://github.com/CyberBrainiac/houndex";

/** The addresses of the pages. Links, redirects and tests use them. */
export const paths = {
  home: "/",
  signIn: "/sign-in",
  privacy: "/privacy",
  terms: "/terms",
  unsubscribe: "/unsubscribe",
  vacancies: "/vacancies",
  // The ID can be the text of an address, which is outside data.
  vacancy: (id: number | string) =>
    `/vacancies/${encodeURIComponent(String(id))}`,
  applications: "/applications",
  searchRequests: "/search-requests",
  newSearchRequest: "/search-requests/new",
  searchRequest: (id: number | string) =>
    `/search-requests/${encodeURIComponent(String(id))}`,
  settings: "/settings",
  notifications: "/settings/notifications",
  agentAccess: "/settings/agent-access",
  scrapeStatus: "/admin/scrape-status",
};
