# Design — 261222-0651 Page access

This file gives the decisions (§1), the shapes of the code (§2), the flow of a visit (§3) and the work of the sign-in change (§4).

## 1. Decisions

| ID   | Decision                                                                                                                                                                                                    | Reason                                                                                                                                                                                                         |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PA1  | NEW `apps/front/src/lib/routes.ts` holds `ROUTE_ACCESS` (path pattern → `public`, `customer` or `admin`) and `paths` (the paths for links). A test compares the keys with the `page.tsx` files.             | Deny by default for pages: a new page with no access level fails the test. Links and tests read one list.                                                                                                      |
| PA2  | `getSession(): Promise<Session \| null>` in NEW `src/lib/session/session.ts` is the only code that reads the session. It uses `cache()` of React and `import 'server-only'`.                                | The sign-in change replaces one function. `cache()` gives one read for each page render. A Client Component cannot import the file (SEC-02.5).                                                                 |
| PA3  | `requireSession(path)` in NEW `src/lib/session/guard.ts` gives the session, or calls `redirect()` to `/sign-in?next=<path>`. Each protected `page.tsx` calls it before it loads data or calls `notFound()`. | A layout does not render again on each navigation, so a check in a layout can miss a visit. A check only in `proxy.ts` is not enough (SEC-01.6).                                                               |
| PA4  | `requireAdmin(path)` calls `requireSession(path)`. A session with no role `admin` gets `notFound()`.                                                                                                        | `forbidden()` of Next.js is experimental. A `404` does not tell a customer that the page exists. The back app still answers `403` to the request itself (SEC-01.4).                                            |
| PA5  | The env variable `DEMO_MODE` has the value `true` or no value. `getSession()` and `startDemoSession()` read it on each request. With no value, `getSession()` gives `null`.                                 | Fail closed: a server with no setting has no open page. The value has no `NEXT_PUBLIC_` prefix, so it does not go to the browser.                                                                              |
| PA6  | The demo session is the cookie `__Host-demo-session` with the value `customer` or `admin`, and `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`. It has no `Max-Age`.                                         | The rules of a session cookie apply also to the template (SEC-04.6, SEC-04.11). `Lax` lets a link in Telegram or email open a page with the session. Chromium accepts a `Secure` cookie on `http://localhost`. |
| PA7  | The demo cookie gives access only to pages with demo data. The back app never reads it.                                                                                                                     | Anybody can write this cookie. Real data stays behind the session verifier of the back app (change `261207-1137`).                                                                                             |
| PA8  | `signInTarget(next)` gives the path after the sign-in. It uses `safeRedirectPath()`. A missing or refused value gives `/vacancies`. The page and the action both call it.                                   | The query and the hidden form field are outside data (SEC-03.7).                                                                                                                                               |
| PA9  | `SignOutButton` clears the React Query cache, then calls the Server Action `endSession()`.                                                                                                                  | The cache stays in memory. The next person in the same tab must not see the data of the last one.                                                                                                              |
| PA10 | The protected pages have no `loading.tsx`.                                                                                                                                                                  | With a `loading.tsx`, Next.js starts the response with `200` before the guard runs. With no such file, the guard gives a real `307` or `404`.                                                                  |
| PA11 | The config of Vitest points `server-only` to an empty NEW file `src/test/server-only.ts`.                                                                                                                   | Next.js handles the import itself, so no package exists for Vitest.                                                                                                                                            |

## 2. Shapes

```ts
// apps/front/src/lib/routes.ts
export type RouteAccess = 'public' | 'customer' | 'admin';

/** The access level of each page (openspec change 261222-0651, PA1). */
export const ROUTE_ACCESS: Readonly<Record<string, RouteAccess>> = {
  '/': 'public',
  '/sign-in': 'public',
};

export const paths = {
  home: '/',
  signIn: '/sign-in',
  vacancies: '/vacancies', // the page comes with change 261222-0652
};
```

```ts
// apps/front/src/lib/session/session.ts
import 'server-only';

export interface Session {
  id: string;
  name: string;
  email: string;
  roles: string[];
}

export const getSession = cache(async (): Promise<Session | null> => {
  if (process.env.DEMO_MODE !== 'true') return null;
  const value = (await cookies()).get(DEMO_COOKIE)?.value;
  return DEMO_SESSIONS.get(value ?? '') ?? null; // a Map: the value is outside data (SEC-03.13)
});
```

```ts
// apps/front/src/lib/session/guard.ts
export async function requireSession(path: string): Promise<Session> {
  const session = await getSession();
  if (!session) redirect(`${paths.signIn}?next=${encodeURIComponent(path)}`);
  return session;
}

export async function requireAdmin(path: string): Promise<Session> {
  const session = await requireSession(path);
  if (!session.roles.includes('admin')) notFound();
  return session;
}
```

```ts
// apps/front/src/lib/session/actions.ts
'use server';
export async function startDemoSession(formData: FormData): Promise<void>; // fields: role, next
export async function endSession(): Promise<void>;
```

Both Server Actions work with no session: one starts it, and one deletes a cookie of the caller only (SEC-01.7). Next.js compares `Origin` with `Host` for each Server Action, and `serverActions.allowedOrigins` stays unset (SEC-01.14).

## 3. A visit to a protected page

```mermaid
flowchart TD
  S(["Open a protected page"]) --> A[["requireSession(path)"]]
  A --> Q1{"session exists?"}
  Q1 -- "yes" --> Q2{"page needs the role admin?"}
  Q1 -- "no" --> R(["Redirect to /sign-in?next=path"])
  Q2 -- "yes" --> Q3{"session has the role admin?"}
  Q2 -- "no" --> P1(["Show the page"])
  Q3 -- "yes" --> P2(["Show the admin page"])
  Q3 -- "no" --> N(["Show the not found page"])
```

## 4. Work of the sign-in change

| Part                                      | Work                                                                                     |
| ----------------------------------------- | ---------------------------------------------------------------------------------------- |
| `getSession()`                            | Read the real session cookie and ask the back app for the user. Keep the type `Session`. |
| `/sign-in`                                | Show "Continue with Google" in place of the demo buttons.                                |
| `startDemoSession()`, `DEMO_MODE`, cookie | Delete them, or keep them for development only.                                          |
| `endSession()`                            | End the session in the back app also (SEC-04.7).                                         |
| A `401` of a request of an open page      | Open the sign-in page, then the same page again (`docs/frontend-error-handling.md` §7).  |
| Guards, `ROUTE_ACCESS`, pages             | No change.                                                                               |
