# Design — 261223-1514 Development session

## 1. Decisions

| ID   | Decision                                                                                                                                                                                                                                                                                                     | Reason                                                                                                                                                                                   |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DS1  | The session cookie is `__Host-session`. In development, its value is `DEV_ADMIN_TOKEN`.                                                                                                                                                                                                                      | The sign-in change can keep the cookie name, `getSession()`, `endSession()` and the API layer. A cookie of `localhost:3001` also goes to `localhost:3000`, because a cookie has no port. |
| DS2  | `DevAdminVerifier` reads the token from `Authorization: Bearer`, then from the cookie. It compares both in the same way, with `timingSafeEqual()` of the hashes.                                                                                                                                             | `curl` keeps the header, and the browser uses the cookie. One token and one check are easier to keep safe.                                                                               |
| DS3  | At each request with the correct token, `DevAdminVerifier` adds the `app_user` row of the development admin with `createMany({ skipDuplicates: true })`. The row has the ID of change `261223-1259` (DA3), the email `developer@houndex.example`, the name `Developer` and the roles `['admin']`.            | A search request needs an `app_user` row. The developer needs no seed step, and a new database or `DELETE /me` does not break the session. The extra query runs only in development.     |
| DS4  | The API layer sends each request with `credentials: 'include'`. The back app sends `Access-Control-Allow-Credentials: true`, still for the one origin `CORS_ORIGIN`.                                                                                                                                         | The browser sends a cookie to another origin only with both. `CrossSiteGuard`, `JsonBodyGuard` and `SameSite=Lax` stop the requests of other sites (SEC-01.11, SEC-01.12, SEC-04.6).     |
| DS5  | `getSession()` runs on the Next server. It reads the cookie and sends `GET /me` with only this cookie, with no retry and a time limit of 5 seconds. No cookie gives `null` with no request. `401` gives `null`. Each other error rejects.                                                                    | The back app is the one place that checks a session. A stopped back app shows the error screen, not a false sign-out. `cache()` of React gives one request for each page render.         |
| DS6  | NEW `getOptionalSession()` gives `null` after an error. The public pages, the sign-in page and the header of the protected pages use it.                                                                                                                                                                     | The home page opens also when the back app does not answer. A protected page then shows the error screen below its header.                                                               |
| DS7  | The sign-in page shows the button only with `NODE_ENV=development` and a value of `DEV_ADMIN_TOKEN`. The NEW Server Action `startDevSession()` checks the same two conditions, then sets the cookie.                                                                                                         | A forgotten variable on a server opens nothing. The variable has no prefix `NEXT_PUBLIC_`, and the cookie is `HttpOnly`, so no browser code gets the token (SEC-04.6, SEC-07.1).         |
| DS8  | `DEMO_MODE`, the demo sessions, `startDemoSession()` and `isDemoMode()` go away. The notice of the demo data shows on each protected page until change `261223-1515`.                                                                                                                                        | A demo session has no access to the back app, so each page with real data answers `401` to it.                                                                                           |
| DS9  | NEW `createMockBackApp()` in `apps/front/src/test/mock-back-app.ts`: `handle({ method, path, query, body })` gives a status and a body from data in memory. The unit tests put it behind the global `fetch`. The journey tests run it as an HTTP server on port 3100, with other data for each cookie value. | The CI job `journey` has no database. One mock for both test types keeps the answers equal. Parallel journey tests do not change the data of each other.                                 |
| DS10 | The sign-in change deletes the button, `startDevSession()`, `DevAdminVerifier` and `DEV_ADMIN_TOKEN` of the two apps.                                                                                                                                                                                        | With a sign-in, the developer uses a real account with the role `admin`.                                                                                                                 |

## 2. Flow

```mermaid
sequenceDiagram
  participant D as Browser
  participant N as Next server
  participant B as Back app
  D->>N: click "Continue as the developer"
  N-->>D: cookie __Host-session, redirect to /vacancies
  D->>N: GET /vacancies
  N->>B: GET /me with the cookie
  B->>B: check the token, add the account
  B-->>N: 200, the account
  N-->>D: the page
  D->>B: GET /search-requests with the cookie
  B-->>D: 200, the data
```

## 3. Cookie value

The cookie value is outside data. `getSession()` sends it to the back app only when it has 1 to 200 characters of `A-Z`, `a-z`, `0-9`, `_` and `-`. Another value gives `null` with no request, so it cannot add a second cookie or header.

## 4. Points for the sign-in change

| Point                                                                                                     | Reason                                                                                                  |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| In production, the front app and the back app need one host, for example with the path `/api` on a proxy. | A cookie with the prefix `__Host-` goes to one host only (SEC-04.11).                                   |
| `GET /me` needs another rate limit for the Next server.                                                   | All customers have the IP address of the Next server there: 100 requests in 60 seconds for all of them. |
| `401` in the browser opens the sign-in page (`docs/frontend-error-handling.md` §7).                       | A real session ends after some time. The development session has no end time.                           |
