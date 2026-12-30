# Authentication and authorization

This page describes how a person signs in to Houndex, how the apps check each request, and how a person gets a new password. It holds the flows, the tables, the endpoints, the decisions and the protection against common attacks. It covers MVP-06 of the business requirements document "Houndex MVP" (Google Drive).

The OpenSpec changes (section 13) hold the requirements, all columns and the code contracts. When a spec and this page differ, the spec is correct: update this page. The security rules (`SEC-xx.y`) are in [`security.md`](security.md).

Status: approved on 2026-12-30. **Nothing is built yet.** The changes of section 13 are `Draft`. The research with all alternatives is in the Git history: `git show 188298b:docs/auth-architecture.md`.

## 1. Overview

| Question                                 | Answer                                                                                                       |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| How does a person sign in?               | With the Google button, or with the email and a password.                                                    |
| When does a person need a code by email? | For a new account with a password, and for a forgotten password. Not at each sign-in, and never with Google. |
| How do the apps remember the person?     | A random token in the cookie `__Host-session`. PostgreSQL has only its hash. No JWT.                         |
| Who checks the rights?                   | Only the back app, for each request: the session, the role, then the owner in the database query.            |
| What if both ways have the same email?   | One account, when Google owns the mailbox (section 6).                                                       |

## 2. Terms

| Term                 | Meaning                                                                                                       |
| -------------------- | ------------------------------------------------------------------------------------------------------------- |
| **User session**     | One `user_session` row: the sign-in of a customer in one browser.                                             |
| **ID token**         | A text that Google signs. It tells who the person is.                                                         |
| **Google nonce**     | A random value that connects an ID token with one browser.                                                    |
| **Email flow**       | The way from a typed email to a new password, in one browser. The cookie `__Host-email-code` holds its token. |
| **Email code**       | The 8 digits of an email flow.                                                                                |
| **Password restore** | The person forgot the password. The proof is an email code.                                                   |
| **Password reset**   | The person knows the password and changes it in the settings.                                                 |

## 3. Parts

```mermaid
flowchart LR
  B["Browser"] -- "pages" --> F["Front app"]
  B -- "API calls with<br/>the cookie" --> A["Back app"]
  B -- "button, ID token" --> G["Google"]
  F -- "GET /me with<br/>the cookie" --> A
  A -- "public keys" --> G
  A --> D[("PostgreSQL<br/>hashes only")]
  D -- "email jobs" --> W["Worker"]
  W --> R["Resend"]
```

- **The back app decides.** The front app only hides pages and buttons.
- **One host.** A browser sends a `__Host-` cookie only to the host that set it. In production, the pages are at `https://houndex.online`, and the API is at `https://houndex.online/backend` ([`deployment.md`](deployment.md)). In development, `localhost:3000` and `localhost:3001` share the cookies.
- The mailer of the digest sends the emails ([`mailer-architecture.md`](mailer-architecture.md)).

## 4. Flows

### 4.1 Google

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as Back app
  participant G as Google
  participant D as PostgreSQL

  B->>A: POST /auth/google/nonce
  A-->>B: client ID, nonce + cookie __Host-google-nonce
  B->>G: load the script, show the button
  B->>G: click, choose the account
  G-->>B: ID token with the nonce
  B->>A: POST /auth/google (ID token, remember) + cookie
  A->>A: check the ID token
  A->>D: find or make the customer, save the session
  A-->>B: cookie __Host-session
```

| Check                            | Who                                                                            |
| -------------------------------- | ------------------------------------------------------------------------------ |
| Signature, `iss`, `aud`, `exp`   | `verifyIdToken()` of `google-auth-library`                                     |
| `nonce`, `email_verified`, `sub` | Our code: the library accepts a wrong nonce and an email that is not confirmed |

Two rules that are easy to miss:

- With no `GOOGLE_CLIENT_ID`, the endpoints answer `503` and never call the library. Without a client ID, the library accepts an ID token of another site.
- Never log the error text of the library. It can have the ID token and the email.

**The script of Google** needs 4 exceptions from the security rules:

| Rule      | Exception                                                                                                    |
| --------- | ------------------------------------------------------------------------------------------------------------ |
| SEC-04.14 | An ID token with a nonce, in place of the authorization code flow                                            |
| SEC-06.10 | `https://accounts.google.com/gsi/client` has no `integrity`, because Google changes the file                 |
| SEC-05.8  | The CSP permits the frame, the requests and the styles of the button                                         |
| SEC-05.9  | `Cross-Origin-Opener-Policy: same-origin-allow-popups`. With `same-origin`, the window of Google stays blank |

The headers are on all pages, because Next.js opens `/sign-in` from another page with no new document. The script loads only on the sign-in pages. Google sees the visit of these pages before the click.

No test ran with the real Google script yet. The first task of change `261230-1539` is this test on a PC. The way back is a redirect to Google with the same library.

### 4.2 New account and password restore

One flow serves both. The page does not know if the email has an account.

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as Back app
  participant D as PostgreSQL
  participant W as Worker

  B->>A: POST /auth/email-code (email)
  A->>D: save the flow and a job
  A-->>B: 202 + cookie __Host-email-code
  W->>D: look for the account, save the HMAC of a new code
  W-->>B: email with 1234 5678
  B->>A: POST /auth/check-code (code) + cookie
  A->>D: count the try, then compare
  A-->>B: 204 + new cookie value
  B->>A: POST /auth/set-password (password) + cookie
  alt new account
    A->>D: make the customer and a session
    A-->>B: signed in
  else restore
    A->>D: save the password, delete all sessions
    A-->>B: sign in with the new password
  end
```

The worker chooses the email:

| The address has                            | Email                               |
| ------------------------------------------ | ----------------------------------- |
| No account                                 | Code for a new account              |
| An account with a password                 | Code for a new password             |
| Only a Google sign-in, or the role `admin` | "Sign in with Google", with no code |

- **No account exists before the code.** So nobody can prepare an account for the email of another person.
- The try is counted before the comparison, in one SQL statement. Parallel requests get no more than 5 tries.
- **The code in the email:** 2 groups of 4 digits with a CSS gap, so one double click selects all. No code is in the subject. An email cannot have a copy button, because it has no JavaScript.
- **The code on the page:** one field. It accepts spaces and dashes, paste and the suggestion of the phone. The page checks the code after the last digit and sends the same wrong code only one time.

### 4.3 Sign-in with the password

```mermaid
flowchart TD
  S(["POST /auth/sign-in"]) --> A{"under the limits of the<br/>IP address and the email?"}
  A -- "yes" --> C{"account found, no admin<br/>and no wait?"}
  A -- "no" --> T(["429"])
  C -- "yes" --> D["Argon2id with<br/>the salt of the account"]
  C -- "no" --> E["Argon2id with<br/>a fixed salt"]
  E --> X1(["401, same text"])
  D --> G{"hash is equal?"}
  G -- "yes" --> R(["204 + session"])
  G -- "no" --> H["count the wrong try"]
  H --> X2(["401, same text"])
```

Each refused sign-in calculates one hash, so the time of the answer does not tell if the email has an account.

### 4.4 Password reset

`PUT /me/password` needs the session and the current password. It deletes all sessions, starts a new one for this browser and sends a notice email. A customer with only Google has no password and does not see the form.

## 5. Sessions

| Session                                                    | Ends after                           | Ends with no request for |
| ---------------------------------------------------------- | ------------------------------------ | ------------------------ |
| Customer, `Remember me on this device` is on (the default) | 30 days                              | 7 days                   |
| Customer, the checkbox is off                              | 12 hours, or when the browser closes | 2 hours                  |
| Admin                                                      | 24 hours                             | 1 hour                   |

- For an admin with the checkbox off, the shorter time counts: 12 hours and 1 hour.
- The checkbox counts for both ways to sign in. It does not end the session of Google in the browser of a shared computer, and the page tells it.
- The cookie `__Host-session` has `HttpOnly`, `Secure`, `SameSite=Lax` and `Path=/`. With the checkbox off, it has no `Max-Age`.
- Each sign-in makes a new token and deletes the old session of this browser.
- The back app reads the roles from `app_user` for each request, so a removed role stops at once.
- A session also ends with the sign-out, `Sign out on all devices`, a new password and the deletion of the account.
- **Development:** `DEV_ADMIN_TOKEN` and the button `Continue as the developer` stay ([`development.md`](development.md)). They have no effect outside development.

## 6. One account for both ways

```mermaid
flowchart TD
  S(["profile from Google"]) --> A{"known Google ID?"}
  A -- "yes" --> R1(["sign in"])
  A -- "no" --> B{"an account with a password<br/>has this email?"}
  B -- "yes" --> C{"Google owns the mailbox<br/>and no admin?"}
  B -- "no" --> R2(["make a customer"])
  C -- "yes" --> R3(["add Google to<br/>this account"])
  C -- "no" --> X(["409: sign in with<br/>the password"])
```

**Google owns the mailbox** when the address ends with `@gmail.com` or the ID token has the claim `hd` (a company mailbox at Google). For another address, Google checked the email one time in the past, and the mailbox can have a new owner today.

## 7. Authorization

The guards run in this order: rate limit, cross-site check, JSON body, session, role. A new route is closed until a developer opens it with `@Public()`.

| Action                                     | Visitor | Customer       | Admin          |
| ------------------------------------------ | ------- | -------------- | -------------- |
| Public pages, sign-in                      | yes     | yes            | yes            |
| Own account, search requests, statuses     | no      | only their own | only their own |
| Scrape status, manual scrape, site filters | no      | no             | yes            |
| Data of another customer                   | no      | no             | no             |

- The owner is in the query: `findFirst({ where: { id, userId: user.id } })`. An object of another customer gives `404` (SEC-01.1, SEC-01.2).
- Only SQL gives the role `admin`. Give it only to an account with a Google sign-in: a password never opens an admin account.

## 8. Tables

`app_user` and `user_identity` exist ([`user-data-architecture.md`](user-data-architecture.md)). The other three are new.

```mermaid
erDiagram
  app_user ||--o{ user_identity : "signs in with"
  app_user ||--o{ user_session : "has"
  app_user ||--o| password_credential : "can have"
  app_user |o--o{ email_code : "gets"

  user_session {
    uuid id PK
    uuid user_id FK
    char token_hash UK "SHA-256"
    boolean remember
    timestamptz created_at
    timestamptz last_used_at
  }
  password_credential {
    uuid user_id PK, FK
    varchar email UK "lowercase"
    varchar password_hash "Argon2id"
    int failed_count
    timestamptz next_try_at
    timestamptz updated_at
  }
  email_code {
    uuid id PK
    char flow_hash UK "SHA-256 of the cookie"
    varchar email
    uuid user_id FK "null: new account"
    char code_hash "HMAC, null: not sent"
    smallint tries
    timestamptz created_at
    timestamptz sent_at
    timestamptz checked_at
    timestamptz expires_at
    timestamptz used_at
  }
```

`DELETE /me` deletes all rows of the customer with `ON DELETE CASCADE`. The job `auth-cleanup` deletes old sessions and old codes each day at 03:30.

## 9. Endpoints

| Endpoint                                         | Right                       | Limit                                                                          | Change        |
| ------------------------------------------------ | --------------------------- | ------------------------------------------------------------------------------ | ------------- |
| `POST /auth/google/nonce`                        | public                      | 20 a minute for each IP address                                                | `261230-1532` |
| `POST /auth/google`                              | cookie of the nonce         | 20 a minute for each IP address                                                | `261230-1532` |
| `POST /auth/sign-in`                             | public                      | 5 a minute for each IP address and each email                                  | `261230-1534` |
| `POST /auth/email-code`                          | public                      | 5 a minute for each IP address; 3 emails an hour and 10 a day for each address | `261230-1536` |
| `POST /auth/check-code`                          | cookie of the flow          | 5 a minute for each IP address, 5 tries for each code                          | `261230-1536` |
| `POST /auth/set-password`                        | cookie after a correct code | 5 a minute for each IP address                                                 | `261230-1537` |
| `POST /auth/sign-out`, `POST /auth/sign-out-all` | session                     | default                                                                        | `261230-1531` |
| `PUT /me/password`                               | session                     | 5 a minute for each customer                                                   | `261230-1537` |
| `PUT /me/name`                                   | session                     | default                                                                        | `261230-1542` |

Over the limit of the emails, the answer is the same `202`, and no email goes out.

**Pages:** `/sign-in`, `/sign-up`, `/forgot-password`, `/set-password`, and the blocks of `/settings` for the name, the password and the devices.

| Env variable       | App         | Use                                                                                                                          |
| ------------------ | ----------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `GOOGLE_CLIENT_ID` | API         | The client ID of Google. It is not a secret. With no value, the Google sign-in is off. The front app gets it with the nonce. |
| `AUTH_CODE_SECRET` | API, worker | The secret of the HMAC of the codes. With no value, the email codes are off.                                                 |

On the server, both are in `/srv/houndex/secrets/app.env`.

## 10. Decisions

| Decision                                                                                                                                     | Reason                                                                                                       |
| -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Google button with `google-auth-library`, not Passport or a redirect.                                                                        | Google recommends it and maintains both parts. The Passport package for Google had its last release in 2019. |
| Own code for the sessions, codes and passwords, not Better Auth. All crypto comes from `node:crypto`.                                        | It fits the guards, the limits and the mailer that exist. This is an accepted exception from SEC-04.1.       |
| Sessions in the database, no JWT.                                                                                                            | A deleted row ends the session at once. There is one back app and one database.                              |
| A code by email, not a link.                                                                                                                 | It works when the email is on the phone and the app is on the PC.                                            |
| 8 digits, 15 minutes, 5 tries, only in the browser that asked.                                                                               | One year of guesses opens an account with a chance of 0.02%. With 6 digits, it is 1.8%.                      |
| The password comes after the code.                                                                                                           | It stops account pre-hijacking.                                                                              |
| Passwords have 15 to 128 characters and no other rule. Pwned Passwords refuses the known stolen ones.                                        | NIST asks for 15 when the password is the only proof.                                                        |
| Argon2id with 19 MiB, 2 passes and 1 lane.                                                                                                   | The minimum of OWASP, with no new package.                                                                   |
| No automatic sign-in after a restore.                                                                                                        | The person proves that they know the new password.                                                           |
| 60 of the 100 emails a day are for the digest.                                                                                               | Without a limit, the digest of the evening can stop all codes until the night.                               |
| Sender `sign-in@account.houndex.online`.                                                                                                     | A spam report about a digest does not stop the codes.                                                        |
| The name is optional. The app does not ask for it and does not take it from Google. With no name, it shows the part of the email before `@`. | The app does not need it.                                                                                    |
| The line "By continuing, you agree to the Terms of use and the Privacy policy." and no checkbox.                                             | One click less.                                                                                              |
| A new customer opens the form of the first search request.                                                                                   | An empty feed does not help.                                                                                 |
| The sign-up is open for everybody.                                                                                                           | An invitation needs more code.                                                                               |

## 11. Common attacks

| Attack                                   | Protection                                                                                   | Rule                           |
| ---------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------ |
| Password list of another site            | Limits, Pwned Passwords, 15 characters                                                       | SEC-04.4, SEC-04.8             |
| Guessing of a password                   | 5 tries a minute. After 10 wrong tries, a wait of 1 to 15 minutes. After 100, only a restore | SEC-04.4                       |
| Guessing of a code                       | 5 tries, the cookie of the browser, 10 codes a day                                           | SEC-04.4, SEC-04.12            |
| Learning who has an account              | Same answer, status and work for each email                                                  | SEC-04.3, SEC-04.12            |
| Account pre-hijacking                    | No account before the code. The join rule of section 6                                       | SEC-04.14                      |
| XSS steals the session                   | `HttpOnly` cookie, strict CSP                                                                | SEC-04.6, SEC-05.8             |
| CSRF                                     | `SameSite` cookies, JSON body, `Sec-Fetch-Site`                                              | SEC-01.10 to SEC-01.12         |
| Session fixation                         | New token at each sign-in and after the code                                                 | SEC-04.9                       |
| Stolen cookie                            | Times on the server, sign-out deletes the row, a new password ends all sessions              | SEC-04.7, SEC-04.10, SEC-04.13 |
| Stolen database                          | Only hashes and HMACs                                                                        | SEC-04.2                       |
| ID token of another site or browser      | `aud` and the nonce                                                                          | SEC-04.14                      |
| Data of another customer by a changed ID | Owner in the query, `404`                                                                    | SEC-01.1, SEC-01.2             |
| Open redirect with `next`                | `signInTarget()`                                                                             | SEC-03.7                       |
| Private answer in a cache                | `Cache-Control: no-store` on each answer of the API                                          | –                              |
| Secrets in the log                       | Never the token, the cookie, the password, the code or the email                             | SEC-10.6                       |

**Accepted risks:**

- A person can type the code into a fake page. The email warns about it. Only passkeys stop it.
- A person who sends wrong passwords for an email all the time also stops the owner. Google and the restore still work.
- Many requests from many IP addresses can use up the 40 emails a day. The developer gets an alert. The next step is Cloudflare Turnstile on the form.
- The Google script runs on the sign-in pages.

## 12. Before the launch

1. **Google Cloud Console:** an OAuth client of the type "Web application" with the JavaScript origins `https://houndex.online`, `http://localhost` and `http://localhost:3001`. The status is "In production". No redirect address is necessary.
2. **Resend and Cloudflare:** the domain `account.houndex.online` with its DNS records, and an API key that can send from all domains.
3. **Server:** `GOOGLE_CLIENT_ID` and `AUTH_CODE_SECRET` in `app.env`.
4. **Legal text** of `/terms` and `/privacy`. The privacy policy names Google (also the script), Resend and the sign-in emails.
5. **Checks by hand:** the Google button in Chrome, Safari and Firefox with `CSP_MODE=enforce`. The code email in Gmail (web, Android, iOS), Apple Mail and Outlook.

## 13. Changes

```mermaid
flowchart LR
  A["1531<br/>sessions"] --> B["1532<br/>Google, back app"]
  B --> C["1534<br/>password sign-in"]
  C --> E["1536<br/>email code"]
  D["1535<br/>emails"] --> E
  E --> F["1537<br/>set a password"]
  F --> G["1538<br/>one account"]
  B --> H["1539<br/>Google button"]
  N["1542<br/>optional name"] --> H
  F --> I["1540<br/>pages"]
  H --> I
  I --> J["1541<br/>account page"]
```

`261230-1533` depends on no other change. Do it before the codes go to production.

| Change        | Title                                                                                                          |
| ------------- | -------------------------------------------------------------------------------------------------------------- |
| `261230-1531` | [Sessions of the customers](../openspec/changes/261230-1531-user-session/proposal.md)                          |
| `261230-1532` | [Google sign-in in the back app](../openspec/changes/261230-1532-google-sign-in/proposal.md)                   |
| `261230-1533` | [Daily limit of the email digests](../openspec/changes/261230-1533-digest-daily-limit/proposal.md)             |
| `261230-1534` | [Sign-in with the email and the password](../openspec/changes/261230-1534-password-sign-in/proposal.md)        |
| `261230-1535` | [Emails of the sign-in](../openspec/changes/261230-1535-sign-in-emails/proposal.md)                            |
| `261230-1536` | [Code by email](../openspec/changes/261230-1536-email-code/proposal.md)                                        |
| `261230-1537` | [New account, password restore and password reset](../openspec/changes/261230-1537-set-password/proposal.md)   |
| `261230-1538` | [One account for Google and the password](../openspec/changes/261230-1538-account-join/proposal.md)            |
| `261230-1539` | [Google button on the sign-in page](../openspec/changes/261230-1539-google-button/proposal.md)                 |
| `261230-1540` | [Pages for the email and the password](../openspec/changes/261230-1540-email-sign-in-pages/proposal.md)        |
| `261230-1541` | [Sign-out and password on the account page](../openspec/changes/261230-1541-account-security-page/proposal.md) |
| `261230-1542` | [Optional name of a customer](../openspec/changes/261230-1542-optional-name/proposal.md)                       |

## 14. Not in these changes

| Item                                                                                      | Where                                                   |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| A password for an account with only Google, and a change of the email                     | A later change                                          |
| Passkeys                                                                                  | Later. They are the best protection against a fake page |
| Tokens of the AI agents: 32 random bytes, only the hash in the database, only for reading | MVP-14                                                  |
| A short video and a guide for a new customer                                              | A later change                                          |

## 15. Sources

- OWASP: [Authentication](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html), [Forgot Password](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html), [Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html), [Password Storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- NIST SP 800-63B-4: [passwords and limits](https://pages.nist.gov/800-63-4/sp800-63b/authenticators), [session times](https://pages.nist.gov/800-63-4/sp800-63b/aal)
- Google: [best practices](https://developers.google.com/identity/siwg/best-practices), [setup, CSP and COOP](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid), [check of the ID token](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token)
- Account pre-hijacking: [study (USENIX Security 2022)](https://www.usenix.org/conference/usenixsecurity22/presentation/sudhodanan)
