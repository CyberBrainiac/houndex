# Authentication and authorization

This page is the research for the sign-in of Houndex. It shows how a person signs in, how the apps check each request, how a person restores or changes a password, and how each common attack is stopped. It covers MVP-06 of the business requirements document "Houndex MVP" (Google Drive).

Status: **draft for review** (2026-12-24). Nothing of the sign-in is built. The facts about the code were checked on `development` at commit `98c60b4`. After the approval, OpenSpec changes hold the requirements (section 11).

The security rules (`SEC-xx.y`) are in [`security.md`](security.md). This page does not repeat them. It shows how to apply them.

## 1. Summary

| Question                              | Recommendation                                                                                                                                         |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| How does a person sign in?            | **Step 1 (MVP): only Google.** MVP-06 says this already. Step 2, later: email and password.                                                            |
| How do the apps remember the person?  | A random token in the cookie `__Host-session`. PostgreSQL holds only the SHA-256 hash of the token. No JWT.                                            |
| Who checks the rights?                | Only the back app, for each request: first the session, then the role, then the owner in the database query.                                           |
| How does a person restore a password? | A link by email. It works one time and for 30 minutes. The new password ends all sessions.                                                             |
| Which library?                        | `openid-client` for Google and `crypto.argon2` of Node.js for passwords. The session code is ours and small. Better Auth is the second choice (§11.3). |

Why Google first: with no password in our database, nobody can steal, guess or restore one here. Step 1 also needs no email service. Sections 6 to 8 are ready for the day when passwords come.

**Your decisions are in section 12.**

## 2. Terms

| Term                 | Meaning                                                                                                              |
| -------------------- | -------------------------------------------------------------------------------------------------------------------- |
| **Authentication**   | The check of who the person is. The result is a session.                                                             |
| **Authorization**    | The check of what this person can do. It runs for each request.                                                      |
| **Password restore** | The person **forgot** the password and has no session. The proof is the access to the mailbox (§7).                  |
| **Password reset**   | The person **knows** the password, has a session and sets a new one in the settings (§8).                            |
| **Token**            | A random text of 32 bytes from `crypto.randomBytes()`. Who has the token has the right, so it is as secret as a key. |
| **Hash**             | A one-way result of a function. The database holds the hash, so a stolen database gives no working token.            |
| **Email link**       | A link in an email with a token. It works one time.                                                                  |

Many sites call both password flows "reset". This page keeps two names, because the proof is different.

## 3. Big picture

```mermaid
flowchart LR
  B["Browser<br/>cookie __Host-session"]
  P["Reverse proxy<br/>HTTPS, one host"]
  F["Front app<br/>Next.js"]
  A["Back app<br/>NestJS"]
  D[("PostgreSQL<br/>hashes only")]
  G["Google"]

  B -- "all requests" --> P
  P -- "pages" --> F
  P -- "API" --> A
  F -- "GET /me<br/>with the cookie" --> A
  A -- "session, roles, data" --> D
  A -- "code for a profile" --> G
```

- **The back app decides.** The front app only hides pages and buttons. An attacker can call the API with no front app.
- **One host.** The browser sends a `__Host-` cookie only to the exact host that set it. So both apps need one host in production, `houndex.online` and a path for the API. The front app has the route `/api/csp-report`, so the path of the API cannot be `/api` with no exception for this route.
- In development, `localhost:3000` and `localhost:3001` share the cookie, because a cookie does not depend on the port.

What exists and what is new:

| Part                                                                                            | State                                  |
| ----------------------------------------------------------------------------------------------- | -------------------------------------- |
| `AuthGuard`, `RolesGuard`, `@Public()`, `@Roles()`, `@CurrentUser()`                            | Exists                                 |
| `CrossSiteGuard`, `JsonBodyGuard`, `ThrottlerGuard` (100 requests a minute for each IP address) | Exists                                 |
| `app_user`, `user_identity`, `UserAccountService.signIn(profile)`                               | Exists. Nothing calls `signIn()` yet.  |
| `getSession()`, `requireSession()`, `requireAdmin()`, `signInTarget()` in the front app         | Exists                                 |
| `SESSION_VERIFIER`: today `DevAdminVerifier` or `NoSessionVerifier`                             | **Replace** with a check in PostgreSQL |
| The table `user_session`, the Google sign-in, the sign-out on the server                        | **New** (step 1)                       |
| The passwords, the email links, the email service                                               | **New** (step 2)                       |

## 4. Sign-in with Google (step 1)

The flow is the OpenID Connect authorization code flow with PKCE (SEC-04.14). The browser never gets a token of Google.

```mermaid
sequenceDiagram
  actor U as Person
  participant B as Browser
  participant A as Back app
  participant G as Google
  participant D as PostgreSQL

  U->>B: click "Continue with Google"
  B->>A: GET /auth/google?next=/vacancies
  A->>A: make state, nonce and code_verifier
  A-->>B: redirect to Google + cookie __Host-oauth (10 minutes)
  B->>G: open the page of Google
  U->>G: sign in and agree
  G-->>B: redirect to /auth/google/callback?code&state
  B->>A: GET /auth/google/callback + cookie __Host-oauth
  A->>A: state is equal to the cookie?
  A->>G: code + code_verifier + client secret
  G-->>A: ID token
  A->>A: check signature, iss, aud, exp, nonce, email_verified
  A->>D: signIn(profile): find or create the customer by sub
  A->>D: save the hash of a new session token
  A-->>B: cookie __Host-session, redirect to next
```

What each value stops:

| Value                       | Attack that it stops                                                                                                                     |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `state`                     | The attacker sends a callback link of their own sign-in. The victim then works in the account of the attacker.                           |
| `code_verifier` (PKCE)      | A stolen `code` is useless. Only the browser that started the sign-in has the cookie with the verifier.                                  |
| `nonce`                     | An old ID token cannot be used again.                                                                                                    |
| `aud`, `iss`, signature     | An ID token that Google made for another app does not work here.                                                                         |
| Exact redirect URI          | Google sends the code only to our address.                                                                                               |
| `sub` as the ID of a person | An email can change or move to another person. Google says: do not use the email as an identifier. `user_identity` stores `sub` already. |

Rules for the code:

1. Ask only for the scopes `openid email profile`. Do not ask for offline access. Then the app has no Google tokens to store.
2. Refuse a profile with `email_verified: false`.
3. `next` goes through `safeRedirectPath()` before it goes into the cookie, and again before the redirect (SEC-03.7).
4. Each error opens `/sign-in?error=google` with one general text. The details go only to the log.
5. The callback is a `GET` that writes data. This is an exception from SEC-01.10: the protocol needs it, and `state` protects it. `CrossSiteGuard` lets it through, because it is a `GET` navigation.
6. Call `enableNonRepudiationChecks()` of `openid-client`. Without it, the library does not check the signature of the ID token, because the token comes directly from Google over HTTPS. The standard allows this, but the check costs almost nothing.
7. The cookies need `SameSite=Lax`. With `Strict`, the browser does not send `__Host-oauth` when Google redirects back.

## 5. Session

### 5.1 Why not a JWT

| Question                                  | Token in the database (chosen)    | JWT                                              |
| ----------------------------------------- | --------------------------------- | ------------------------------------------------ |
| Sign-out, password restore, stolen cookie | Delete the row. It works at once. | The JWT works until `exp`, or needs a blocklist. |
| A role is removed                         | The next request sees it.         | The old role is in the JWT until `exp`.          |
| Cost of a check                           | One query with a unique index.    | No query.                                        |
| Extra parts                               | One table.                        | Signing key, key change, refresh tokens.         |

A JWT helps when many services check a session with no common database. Houndex has one back app and one database, so a JWT gives only the disadvantages.

### 5.2 Check of a session

A NEW `DbSessionVerifier` takes the place of `DevAdminVerifier`. `AuthGuard` does not change.

```mermaid
flowchart TD
  S(["verify(request)"]) --> A{"cookie __Host-session<br/>has the right form?"}
  A -- "yes" --> B["hash = SHA-256(token)"]
  A -- "no" --> N1(["null: 401"])
  B --> C[("read user_session and<br/>app_user.roles by hash")]
  C --> D{"row found?"}
  D -- "yes" --> E{"expires_at and idle time<br/>are not over?"}
  D -- "no" --> N2(["null: 401"])
  E -- "yes" --> F["update last_used_at,<br/>once in 5 minutes"]
  E -- "no" --> N3(["null: 401"])
  F --> R(["return id and roles"])
```

- The hash is SHA-256 and not Argon2id. A slow hash protects a text that people can guess. Nobody can guess 32 random bytes, and this check runs for each request.
- The roles come from `app_user` each time. They are not in the session.
- An error of the database gives `401`. `AuthGuard` does this already (SEC-10.2).

### 5.3 Life of a session

```mermaid
stateDiagram-v2
  [*] --> Active: sign-in, new token
  Active --> Active: request, last_used_at changes
  Active --> Ended: sign-out
  Active --> Ended: password restore or reset
  Active --> Ended: sign-out on all devices
  Active --> Ended: account deleted
  Active --> Expired: idle or absolute time is over
  Expired --> [*]: daily job deletes the row
  Ended --> [*]: the row is deleted at once
```

| Setting       | Customer | Admin    | Reason                                                                                                        |
| ------------- | -------- | -------- | ------------------------------------------------------------------------------------------------------------- |
| Absolute time | 30 days  | 24 hours | NIST: 30 days at most for the basic level (AAL1), 24 hours for the next level (AAL2).                         |
| Idle time     | 7 days   | 1 hour   | A person who looks for a job opens the app each few days. An admin session is worth more, so it follows AAL2. |

- Cookie: `__Host-session`, `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, no `Domain`, `Max-Age` of the absolute time.
- Each sign-in makes a new token and deletes the old session of this browser (SEC-04.9). So an attacker cannot give a victim a known token (session fixation).
- **Sign-out has a gap today.** `endSession()` deletes only the cookie. The sign-in change must also call `POST /auth/sign-out`, which deletes the row (SEC-04.7). A stolen copy of the cookie then stops too.
- The settings get a button `Sign out on all devices`.

## 6. Password sign-in (step 2)

### 6.1 New account

The sign-up form asks **only for the email**. The person sets the password after the click on the link.

```mermaid
sequenceDiagram
  actor U as Person
  participant F as Front app
  participant A as Back app
  participant W as Worker
  participant M as Mailbox

  U->>F: type the email
  F->>A: POST /auth/email-link (email)
  A->>W: job with the email
  A-->>F: 202, always the same answer
  F-->>U: "If the address is correct, you get an email"
  W->>W: look for the account, make a token, save its hash
  W->>M: link to set a password
  U->>M: open the link
  M->>F: open /set-password with the token
  U->>F: type a new password
  F->>A: POST /auth/set-password (token, password)
  A->>A: check the token, create the customer
  A-->>F: 204
  F-->>U: page "Sign in"
```

Why the password comes last: with a password in the first form, an attacker signs up with the email of a victim and with their own password. The victim gets the email, clicks "confirm", and the attacker has a password for the account of the victim. This attack has the name "account pre-hijacking". A study of 75 popular sites in 2022 found at least 35 with a hole of this type.

The same endpoint and the same page also do the password restore (§7). One flow is easier to test than two.

The worker chooses the email:

| The address has            | Email                                                           |
| -------------------------- | --------------------------------------------------------------- |
| No account                 | Link to set a password (new account).                           |
| An account with a password | Link to set a new password (restore).                           |
| Only a Google sign-in      | "You sign in with Google", with a link to `/sign-in`. No token. |

### 6.2 Sign-in

```mermaid
flowchart TD
  S(["POST /auth/sign-in"]) --> A{"under the limit for<br/>this IP and this email?"}
  A -- "yes" --> B[("read the account<br/>by the email")]
  A -- "no" --> T(["429"])
  B --> C{"account found?"}
  C -- "yes" --> D["Argon2id of the password<br/>with the stored salt"]
  C -- "no" --> E["Argon2id with<br/>a fixed test salt"]
  E --> X1(["401, same text"])
  D --> G{"hash is equal?"}
  G -- "yes" --> H["delete the old session,<br/>make a new token"]
  G -- "no" --> X2(["401, same text"])
  H --> R(["204 + cookie"])
```

- "Account not found" also calculates a hash. Without it, this answer is faster, and the time tells which emails have an account.
- The text is always `Wrong email or password. After many wrong tries, wait 15 minutes or restore the password.` (SEC-04.3).
- The limits count the email in the request, also when it has no account. So `429` tells nothing about the account.
- The longer wait after 10 wrong tries (section 10, problem 2) is in the row of the account. During this wait, the answer is the same `401` after the same work, also for the correct password. Else the wait tells that the account exists.

### 6.3 How to store a password

| Rule                | Value                                                                                                                                                         |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Function            | Argon2id: 19 MiB of memory, 2 passes, 1 lane (OWASP minimum). Salt of 16 random bytes for each password.                                                      |
| Code                | `crypto.argon2()` of Node.js (since 24.7, the project uses 26). No new package.                                                                               |
| Cost                | 23 ms for one hash in a cloud container with Node 26.14. Measure it again on the server. Four hashes at the same time use about 76 MiB of its 2 GB of memory. |
| Stored text         | The parameters, the salt and the hash. After a change of the parameters, the next sign-in writes a new hash.                                                  |
| Length              | 15 to 128 characters. No rules such as "one digit". No change by date. Paste works.                                                                           |
| Known bad passwords | Ask the free Pwned Passwords API with the first 5 characters of the SHA-1 hash. The password does not leave the back app.                                     |

**15 characters, not 8.** SEC-04.8 has 8 as the minimum. The final NIST SP 800-63B-4 asks for 15 when the password is the only proof, and OWASP says the same. I recommend that step 2 changes the rule.

If the Pwned Passwords API does not answer, the app accepts the password and logs a warning. This check is a help, and its failure must not stop a password restore.

## 7. Password restore (the person forgot it)

### 7.1 Flow

```mermaid
sequenceDiagram
  actor U as Person
  participant F as Front app
  participant A as Back app
  participant W as Worker
  participant D as PostgreSQL
  participant M as Mailbox

  U->>F: "Forgot password", type the email
  F->>A: POST /auth/email-link (email)
  A->>D: add a job, no look at the accounts
  A-->>F: 202, same answer for each email
  W->>D: find the account by the email
  W->>D: end the old links, save the hash of a new token
  W->>M: email to the address from the database
  U->>M: open the link
  M->>F: open /set-password with the token
  F->>F: read the token, remove it from the address bar
  U->>F: type a new password
  F->>A: POST /auth/set-password (token, password)
  A->>D: one transaction (§7.2)
  A-->>F: 204, no session
  W->>M: "Your password was changed"
  F-->>U: page "Sign in"
```

### 7.2 Check of the link

```mermaid
flowchart TD
  S(["POST /auth/set-password"]) --> A{"password is long enough<br/>and not a known bad one?"}
  A -- "yes" --> H["Argon2id of the<br/>new password"]
  A -- "no" --> X1(["400, the link<br/>still works"])
  H --> T["start a transaction"]
  T --> C[("mark the token as used,<br/>only if it is new and in time")]
  C --> D{"1 row changed?"}
  D -- "yes" --> E["save the new hash"]
  D -- "no" --> X2(["400, link is<br/>not valid"])
  E --> G["delete all sessions and<br/>other links of the person"]
  G --> K["commit, add the job<br/>of the notice email"]
  K --> R(["204, no session"])
```

The mark and the check are **one** SQL statement. Two requests with the same token at the same time cannot both win:

```sql
UPDATE email_link
SET used_at = now()
WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()
RETURNING user_id, email;
```

### 7.3 Why each step

| Step                                                              | Problem that it solves                                                                                                                    |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| The API only adds a job. The worker looks for the account.        | The answer and its time are the same for each email. Nobody can learn who has an account.                                                 |
| The email goes to the address **from the database**.              | The typed address can look the same and be another one, for example with an accent. In 2026, Better Auth had this hole (CVE-2026-150674). |
| The link starts with an address from the config.                  | An attacker can change the `Host` header of the request. A link made from it sends the token to the site of the attacker.                 |
| The token is after `#`.                                           | The browser does not send this part to a server. So the token is not in the log of the proxy and not in `Referer`.                        |
| Opening the page does not use the token. Only the `POST` uses it. | Mail services open links to check them. Such a check must not use up the link.                                                            |
| The database holds only the hash.                                 | A stolen backup gives no working links.                                                                                                   |
| All sessions end.                                                 | If a thief had a session, it stops now (SEC-04.10).                                                                                       |
| No automatic sign-in after it.                                    | OWASP asks for it. The person proves that they know the new password.                                                                     |
| The notice email.                                                 | The owner sees a change that they did not make.                                                                                           |
| The account is never locked by a request.                         | Else anybody can lock out another person.                                                                                                 |

**The person lost the mailbox too.** No restore exists. The support does not change an email or a password by hand: this is the easiest way to steal an account with a good story. For a Google sign-in, Google restores the access.

## 8. Password reset (the person knows it)

The form is in the settings and asks for the current password. A session alone is not enough: it can be an open computer or a stolen cookie.

```mermaid
flowchart TD
  S(["PUT /me/password"]) --> A{"has a session?"}
  A -- "yes" --> B{"current password<br/>is correct?"}
  A -- "no" --> X1(["401"])
  B -- "yes" --> C{"new password passes<br/>the rules of §6.3?"}
  B -- "no" --> X2(["400, counts as<br/>a wrong try"])
  C -- "yes" --> D["save the new hash"]
  C -- "no" --> X3(["400"])
  D --> E["delete all sessions and<br/>links of the person"]
  E --> F["make a new session<br/>for this browser"]
  F --> G["add the job of<br/>the notice email"]
  G --> R(["204 + new cookie"])
```

- The hash, the sessions and the links change in one transaction (SEC-10.4).
- The person stays signed in here, with a new token. All other devices are signed out.
- **Password for a Google account:** the settings start a new Google sign-in first. If it was in the last 5 minutes, the person can set a password.
- **Change of the email** of a password account needs the current password, a link to the new address and a notice to the old address. A password restore ends an open change. It is not a part of step 2, unless you want it.

## 9. Authorization

### 9.1 Path of one request

The guards exist and run in this order. A new route is closed until a developer opens it with `@Public()`.

```mermaid
flowchart TD
  S(["request"]) --> A{"under the rate limit?"}
  A -- "yes" --> B{"from our site,<br/>with a JSON body?"}
  A -- "no" --> X1(["429"])
  B -- "yes" --> C{"has a session?<br/>AuthGuard"}
  B -- "no" --> X2(["403 or 415"])
  C -- "yes" --> D{"has the role?<br/>RolesGuard"}
  C -- "no" --> X3(["401"])
  D -- "yes" --> E{"input is valid?<br/>DTO"}
  D -- "no" --> X4(["403"])
  E -- "yes" --> F[("query with<br/>id AND userId")]
  E -- "no" --> X5(["400"])
  F --> G{"row found?"}
  G -- "yes" --> R(["200"])
  G -- "no" --> X6(["404"])
```

A route with `@Public()` skips the check of the session. A route with no `@Roles()` skips the check of the role.

### 9.2 Who can do what

| Action                                                   | Visitor | Customer                                          | Admin               |
| -------------------------------------------------------- | ------- | ------------------------------------------------- | ------------------- |
| Public pages, sign-in                                    | yes     | yes                                               | yes                 |
| Own account, search requests, statuses                   | no      | yes, only their own                               | yes, only their own |
| Vacancies                                                | no      | only found by their searches or with their status | same as a customer  |
| Scrape status, manual scrape, change of the site filters | no      | no                                                | yes                 |
| Data of another customer                                 | no      | no                                                | no                  |

Two roles are enough. A table of permissions gives no advantage for this list.

### 9.3 Owner check

The most common hole in an API is a query by the ID only. The owner must be **in the query** (SEC-01.1):

```ts
// Wrong: each signed-in person can read each search request.
prisma.searchRequest.findUnique({ where: { id } });

// Right: a request of another person gives null, so the answer is 404.
prisma.searchRequest.findFirst({ where: { id, userId: user.id } });
```

The answer is `404` and not `403`, because `403` tells that the object exists (SEC-01.2).

### 9.4 Admin

- Only SQL on the server gives the role `admin`. No endpoint does it, and it stays so.
- The admin Google account must have the 2-step verification of Google.
- The admin session is short (§5.3).
- The sign-in change deletes `DevAdminVerifier`, `DEV_ADMIN_TOKEN` and the button of the developer.

### 9.5 Token of an AI agent (MVP-14, later)

It follows the same rules: 32 random bytes, only the hash in the database, shown one time. It opens only the read endpoints of MCP, has its own limit and never works as a session.

## 10. Common security problems and solutions

"Exists" means that the code is on `development` now. "New" means that the sign-in changes must add it.

| #   | Problem                                                                                                                                                                    | Solution                                                                                                                                                                          | State               | Rule                |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | ------------------- |
| 1   | **Stolen password list of another site** (credential stuffing)                                                                                                             | Step 1 has no passwords. Step 2: limits, Pwned Passwords check, 15 characters.                                                                                                    | New                 | SEC-04.4, SEC-04.8  |
| 2   | **Guessing** of a password                                                                                                                                                 | 5 tries a minute for each IP address and each email. After 10 wrong tries in a row, the wait grows from 1 to 15 minutes. After 100, only a restore opens the password again.      | New                 | SEC-04.4            |
| 3   | **Learning who has an account** (enumeration)                                                                                                                              | Same text, same status and same time in sign-in, sign-up and restore (§6.2, §7.3).                                                                                                | New                 | SEC-04.3, SEC-04.12 |
| 4   | **XSS steals the session**                                                                                                                                                 | `HttpOnly` cookie, React text, `SafeHtml`, strict CSP. **Set `CSP_MODE=enforce` before the launch:** the default `report-only` only reports.                                      | Exists, one setting | SEC-04.6, SEC-05.8  |
| 5   | **CSRF:** another site sends a request with the cookie                                                                                                                     | `SameSite=Lax`, JSON body only, `Sec-Fetch-Site` check, no `GET` that changes data.                                                                                               | Exists              | SEC-01.10 to 01.12  |
| 6   | **Session fixation**                                                                                                                                                       | New token at each sign-in, `__Host-` cookie.                                                                                                                                      | New                 | SEC-04.9, SEC-04.11 |
| 7   | **Stolen cookie works for months**                                                                                                                                         | Idle and absolute time on the server, sign-out deletes the row, sign-out on all devices.                                                                                          | New                 | SEC-04.7, SEC-04.13 |
| 8   | **Stolen database**                                                                                                                                                        | Hashes of the tokens, Argon2id for the passwords, no Google tokens.                                                                                                               | New                 | SEC-04.2, SEC-04.12 |
| 9   | **Account pre-hijacking**                                                                                                                                                  | Password only after the click on the link (§6.1). Google and password accounts never join by the email. A signed-in person connects them in the settings.                         | Part exists (`sub`) | SEC-04.14           |
| 10  | **Reading data of another person** by a changed ID                                                                                                                         | Owner in the query, `404`.                                                                                                                                                        | Exists              | SEC-01.1, SEC-01.2  |
| 11  | **Open redirect:** `?next=https://evil.example`                                                                                                                            | `safeRedirectPath()` and `signInTarget()`.                                                                                                                                        | Exists              | SEC-03.7            |
| 12  | **Front-only check:** a header or a direct call goes around the page guard                                                                                                 | The back app checks each request. Pages call `requireSession()`, not the proxy.                                                                                                   | Exists              | SEC-01.3, SEC-01.6  |
| 13  | **All customers share one rate limit.** The front server calls `GET /me` for each page, so the back app sees one IP address. 100 page views a minute then block everybody. | The front server calls the back app at its internal address and passes on `X-Forwarded-For` of the proxy. `TRUST_PROXY=1`. The port of the back app stays closed to the internet. | New                 | SEC-09.1, SEC-09.8  |
| 14  | **Limit goes around with IPv6**                                                                                                                                            | `@nestjs/throttler` 6.8 counts a `/64` network as one address.                                                                                                                    | Exists              | SEC-09.1            |
| 15  | **Private answer in a cache**                                                                                                                                              | `Cache-Control: no-store` on each answer of `/auth/*`, `/me` and the data of a customer. The back app does not set it today.                                                      | New                 | –                   |
| 16  | **Secrets in the log**                                                                                                                                                     | Log the event, the user ID and the ID of the session row. Never the token, the cookie, the password or the email link.                                                            | New events          | SEC-10.5, SEC-10.6  |
| 17  | **Many emails to a victim** (email bombing)                                                                                                                                | 3 links an hour for each address. Over the limit, the answer is the same and no email goes out.                                                                                   | New                 | SEC-04.4            |

## 11. Data, endpoints and changes

### 11.1 Tables

`app_user` and `user_identity` exist. Step 1 adds `user_session`. Step 2 adds `password_credential` and `email_link`.

```mermaid
erDiagram
  app_user ||--o{ user_identity : "signs in with"
  app_user ||--o{ user_session : "has"
  app_user ||--o| password_credential : "can have"
  app_user |o--o{ email_link : "gets"

  user_session {
    uuid id PK
    char token_hash UK "SHA-256"
    uuid user_id FK
    timestamptz created_at
    timestamptz last_used_at
    timestamptz expires_at
  }
  password_credential {
    uuid user_id PK, FK
    varchar email UK "lowercase"
    varchar password_hash "Argon2id"
    int failed_count
    timestamptz next_try_at
    timestamptz updated_at
  }
  email_link {
    int id PK
    char token_hash UK "SHA-256"
    uuid user_id FK "null: new account"
    varchar email
    timestamptz expires_at
    timestamptz used_at
  }
```

- Each `user_id` has `ON DELETE CASCADE`, so `DELETE /me` also deletes the sessions and the password.
- `app_user.email` stays not unique (change `261223-0911`, UA3). The unique email of the password sign-in is in `password_credential`.
- The daily maintenance job of the worker deletes the expired rows.
- The job of an email holds the address and never the token. The queue deletes it after the run.

### 11.2 Endpoints

| Step | Endpoint                    | Session | Limit                                            |
| ---- | --------------------------- | ------- | ------------------------------------------------ |
| 1    | `GET /auth/google`          | no      | 20 a minute for each IP address                  |
| 1    | `GET /auth/google/callback` | no      | 20 a minute for each IP address                  |
| 1    | `POST /auth/sign-out`       | yes     | default                                          |
| 1    | `POST /auth/sign-out-all`   | yes     | default                                          |
| 2    | `POST /auth/email-link`     | no      | 5 a minute for each IP, 3 an hour for each email |
| 2    | `POST /auth/set-password`   | no      | 5 a minute for each IP address                   |
| 2    | `POST /auth/sign-in`        | no      | 5 a minute for each IP address and each email    |
| 2    | `PUT /me/password`          | yes     | 5 a minute for each customer                     |

The Google routes have a higher limit than SEC-04.4: nobody can guess a password there, and many phones share one IP address.

### 11.3 Library

Checked on 2026-12-24 in the npm registry, the advisories and the source code of the packages.

| Option                                                   | For                                                                                                                                          | Against                                                                                                                                                                                                                   |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`openid-client` 6.9 + our session code** (recommended) | Certified for OpenID Connect. Fits `SESSION_VERIFIER` and `signIn(profile)`. All routes go through our guards, limits, log and error format. | We own the session code and, in step 2, the password flows. They need the tests of section 11.4.                                                                                                                          |
| **Better Auth 1.7** (second choice)                      | Ready flows for passwords, restore, 2-step sign-in and passkeys. Supports Prisma 7, and NestJS 12 through a community package.               | 18 advisories in 2026 on the GitLab list, 2 of them critical. Many are in plugins that we do not need. Its routes do not go through the Nest guards. It needs its own tables. Its defaults do not meet our rules (below). |
| Clerk, Auth0 and other services                          | The least code.                                                                                                                              | The data of the customers goes to another company. The app depends on its price and its work.                                                                                                                             |
| Passport 0.7                                             | Well known in NestJS.                                                                                                                        | The last release is from November 2023. It gives no sessions table and no restore flow.                                                                                                                                   |
| Lucia 3                                                  | –                                                                                                                                            | Deprecated.                                                                                                                                                                                                               |

SEC-04.1 says: no own auth or crypto. With the first option, the protocol and the crypto come from `openid-client` and Node.js. Our code only saves, finds and deletes rows. This is a decision for you, not a fact, because the rule can also be read more strictly.

If you choose Better Auth, change these defaults:

| Default of Better Auth 1.7.32                                   | Change                                                           | Reason         |
| --------------------------------------------------------------- | ---------------------------------------------------------------- | -------------- |
| A password restore does not end the sessions                    | `revokeSessionsOnPasswordReset: true`                            | SEC-04.10      |
| The tokens of the email links are stored as plain text          | `verification.storeIdentifier: 'hashed'`                         | SEC-04.12      |
| Sign-in works before the email is confirmed                     | `requireEmailVerification: true`                                 | Problem 9      |
| A Google account joins an account with the same confirmed email | `accountLinking.disableImplicitLinking: true`                    | Problem 9      |
| Password of 8 characters, scrypt                                | `minPasswordLength: 15`, own `hash` and `verify` with Argon2id   | SEC-04.2, §6.3 |
| Cookie with the prefix `__Secure-` and a signature              | Own cookie name, and a change of `COOKIE_VALUE` in the front app | SEC-04.11      |

The session token itself stays as plain text in its database. The cookie also has a signature, so a stolen database alone gives no session. A stolen database together with the secret does.

### 11.4 Tests that must fail first

Each change has the scenarios of SEC-00.1. These are the ones that people forget:

1. A copy of the cookie gives `401` after the sign-out, the restore and the reset.
2. Two parallel `POST /auth/set-password` with one token: one gives `204`, one gives `400`.
3. A callback with another `state`, or with no cookie, makes no session.
4. An ID token with a wrong `aud`, a wrong `nonce` or `email_verified: false` makes no session.
5. `POST /auth/email-link` gives the same body and status for a known and an unknown email, and does not read `password_credential`.
6. A Google sign-in with the email of a password account does not open this account.
7. A changed `Host` header does not change the link in the email.
8. No log line has the token, the cookie or the password.

### 11.5 Plan

| Order | Change                                                                                                                                       | Needs                                                                                            |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| 1     | Sessions: table, `DbSessionVerifier`, sign-out, times, `no-store`                                                                            | –                                                                                                |
| 2     | Google sign-in in the back app                                                                                                               | A Google OAuth client (you make it)                                                              |
| 3     | Front app: button, error text, sign-out on all devices, delete the developer session                                                         | 1, 2                                                                                             |
| 4     | Production: one host, `TRUST_PROXY=1`, internal address of the back app (done: `API_INTERNAL_URL`, change `261226-1419`), `CSP_MODE=enforce` | The deployment on `houndex.online` ([deployment](deployment.md); change `261226-1420`)           |
| 5     | Step 2: email service, email links, password sign-in, restore, reset                                                                         | SPF, DKIM and DMARC of the domain ([domain and email](domain-and-email-setup.md)); your decision |

For step 2, the free plan of an email service is enough at the start: Resend gives 100 emails a day (checked on 2026-12-25), Brevo 300 (an overview of September 2026). The plan is Resend, also for the email digest (MVP-11). [`mailer-architecture.md`](mailer-architecture.md) §11 tells how to add an email.

## 12. Decisions for you

| #   | Question                                 | Recommendation                                                                                                                           |
| --- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Which sign-in methods are in the MVP?    | Only Google. Passwords come after the launch.                                                                                            |
| 2   | Which library (SEC-04.1)?                | `openid-client` and our own session code. If passwords must be in the MVP, compare again with Better Auth: it saves the most code there. |
| 3   | How long does a session live?            | Customer 30 days, 7 days idle. Admin 24 hours, 1 hour idle.                                                                              |
| 4   | Change SEC-04.8 from 8 to 15 characters? | Yes, with step 2.                                                                                                                        |

**Better solution for later:** passkeys. The person signs in with a fingerprint or a PIN. There is no password to steal, and a fake site cannot use the passkey. `security.md` has them out of scope now. They are a better second method than a password, if step 2 is not urgent.

## 13. Sources

- OWASP cheat sheets: [Authentication](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html), [Forgot Password](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html), [Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html), [Password Storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html), [Credential Stuffing Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Credential_Stuffing_Prevention_Cheat_Sheet.html)
- NIST SP 800-63B-4: [passwords and limits](https://pages.nist.gov/800-63-4/sp800-63b/authenticators), [session times](https://pages.nist.gov/800-63-4/sp800-63b/aal)
- OAuth and Google: [RFC 9700](https://datatracker.ietf.org/doc/html/rfc9700), [claims of the Google ID token](https://developers.google.com/identity/openid-connect/reference), [`openid-client`](https://github.com/panva/openid-client)
- Account pre-hijacking: [study (USENIX Security 2022)](https://www.usenix.org/conference/usenixsecurity22/presentation/sudhodanan), [Microsoft overview](https://www.microsoft.com/en-us/msrc/blog/2022/05/pre-hijacking-attacks)
- Next.js: [authentication guide](https://nextjs.org/docs/app/guides/authentication)
- Node.js: [`crypto.argon2()`](https://nodejs.org/download/release/v26.14.0/docs/api/crypto.html#cryptoargon2algorithm-parameters-callback)
- [Pwned Passwords API](https://haveibeenpwned.com/API/v3)
- Better Auth: [security](https://better-auth.com/docs/reference/security), [email and password](https://better-auth.com/docs/authentication/email-password), [advisories](https://advisories.gitlab.com/pkg/npm/better-auth/), [CVE-2026-150674](https://mallory.ai/stories/01a26b37-347f-7dae-8194-a7346052f109)
- [Free plans of email services](https://freetier.co/articles/free-email-sending-tiers-2026)
