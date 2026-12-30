# Authentication and authorization

This page is the plan for the sign-in of Houndex. It shows how a person signs in, how the apps check each request, how a person restores or changes a password, and how each common attack is stopped. It covers MVP-06 of the business requirements document "Houndex MVP" (Google Drive).

Status: **plan for review** (updated on 2026-12-30). The developer decided the two sign-in methods of the MVP, the code by email and the Google button (section 1). The other choices are recommendations, and section 12 lists the open ones. Nothing of the sign-in is built. The facts about the code were checked on `development` at commit `8b7bae1`. After the approval, OpenSpec changes hold the requirements (section 11.6).

The security rules (`SEC-xx.y`) are in [`security.md`](security.md). This page does not repeat them. It shows how to apply them.

## 1. Summary

**Decided:** the MVP has two sign-in methods, and they come before the Telegram part.

1. **Email and password.** A code by email proves that the mailbox belongs to the person. It is a code and not a link. It is easy to copy and paste, and the page checks it after the last digit (§6.7).
2. **Google.** No code, because Google already confirmed the email. The page shows the button of Google, and the back app checks the answer with `google-auth-library` (§4).

| Question                              | Answer                                                                                                                                       |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| When does a person need the code?     | For a new account and for a forgotten password. **Not** at each sign-in: there the email and the password are enough.                        |
| How does the code work?               | 8 digits, 15 minutes, 5 tries, one use. It works only in the browser that asked for it.                                                      |
| How do the apps remember the person?  | A random token in the cookie `__Host-session`. PostgreSQL holds only the SHA-256 hash of the token. No JWT.                                  |
| Who checks the rights?                | Only the back app, for each request: first the session, then the role, then the owner in the database query.                                 |
| How does a person restore a password? | With the same code and the same page as for a new account. The new password ends all sessions.                                               |
| What if both methods have one email?  | One account, but only when Google is the owner of the mailbox (§4.2).                                                                        |
| What sends the emails?                | The mailer of the digest (`EmailSender`), from a new subdomain (§6.5).                                                                       |
| Which library?                        | `google-auth-library` for Google, `crypto.argon2` of Node.js for passwords, our own small code for the sessions and the email codes (§11.4). |

## 2. Terms

| Term                 | Meaning                                                                                                              |
| -------------------- | -------------------------------------------------------------------------------------------------------------------- |
| **Authentication**   | The check of who the person is. The result is a session.                                                             |
| **Authorization**    | The check of what this person can do. It runs for each request.                                                      |
| **Password restore** | The person **forgot** the password and has no session. The proof is the code from the mailbox (§7).                  |
| **Password reset**   | The person **knows** the password, has a session and sets a new one in the settings (§8).                            |
| **Token**            | A random text of 32 bytes from `crypto.randomBytes()`. Who has the token has the right, so it is as secret as a key. |
| **HMAC**             | A hash with a secret key. Nobody can calculate it without the key, so it can also protect a short code.              |
| **Hash**             | A one-way result of a function. The database holds the hash, so a stolen database gives no working token.            |
| **Email code**       | 8 random digits in an email (also called OTP, one-time password). It proves that the person can read this mailbox.   |
| **Flow token**       | A token in the cookie `__Host-email-code`. It ties an email code to the browser that asked for it.                   |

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
  A -- "public keys" --> G
  B -- "button, ID token" --> G
  D -- "email jobs" --> W["Worker"]
  W -- "email code" --> R["Resend"]
```

- **The back app decides.** The front app only hides pages and buttons. An attacker can call the API with no front app.
- **One host.** The browser sends a `__Host-` cookie only to the exact host that set it. So both apps have one host in production: the pages are at `https://houndex.online`, the API is at `https://houndex.online/backend` ([deployment](deployment.md)).
- In development, `localhost:3000` and `localhost:3001` share the cookie, because a cookie does not depend on the port.

What exists and what is new:

| Part                                                                                            | State                                            |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| `AuthGuard`, `RolesGuard`, `@Public()`, `@Roles()`, `@CurrentUser()`                            | Exists                                           |
| `CrossSiteGuard`, `JsonBodyGuard`, `ThrottlerGuard` (100 requests a minute for each IP address) | Exists                                           |
| `app_user`, `user_identity`, `UserAccountService.signIn(profile)`                               | Exists. Nothing calls `signIn()` yet.            |
| `getSession()`, `requireSession()`, `requireAdmin()`, `signInTarget()` in the front app         | Exists                                           |
| `SESSION_VERIFIER`: today `DevAdminVerifier` or `NoSessionVerifier`                             | **Replace** with a check in PostgreSQL           |
| `EmailSender`, the queue and the worker ([mailer](mailer-architecture.md))                      | Exists. The digest and the alert email use them. |
| The table `user_session`, the sign-out on the server                                            | **New**                                          |
| The Google sign-in                                                                              | **New**                                          |
| The email codes, the passwords, their pages and emails                                          | **New**                                          |

## 4. Sign-in with Google

### 4.1 Flow

This is the way that Google recommends for websites. A script of Google shows the button `Continue with Google`. After the click, Google opens a small window. Then the browser gets an **ID token**: a text with the ID and the email of the person, signed by Google. The front app sends it to the back app, and the back app checks it.

```mermaid
sequenceDiagram
  actor U as Person
  participant B as Browser
  participant A as Back app
  participant G as Google
  participant D as PostgreSQL

  U->>B: open /sign-in
  B->>A: POST /auth/google/nonce
  A-->>B: nonce + cookie __Host-google-nonce (1 hour)
  B->>G: load the script, show the button with the nonce
  U->>B: click the button
  B->>G: small window of Google
  U->>G: choose the account
  G-->>B: ID token with the nonce
  B->>A: POST /auth/google (ID token) + cookie
  A->>G: get the public keys, only when the saved ones are old
  A->>A: check the ID token (table below)
  A->>D: signIn(profile): find the customer by sub (§4.2)
  A->>D: save the hash of a new session token
  A-->>B: cookie __Host-session, delete the nonce cookie
  B-->>U: open the page of next
```

There is no client secret, no redirect address and no callback route. The ID token opens nothing at Google: it only tells who the person is.

What the back app checks:

| Check                         | Who does it                                             | Attack that it stops                                                                                                                     |
| ----------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Signature, `iss`, `exp`       | `verifyIdToken()`                                       | A token that Google did not make, or an old one.                                                                                         |
| `aud` is our client ID        | `verifyIdToken()`, **only when it knows our client ID** | A token that Google made for another site. The owner of that site could sign in here as the person.                                      |
| `nonce` belongs to the cookie | Our code                                                | A stolen token, or a token of the attacker that is sent from the browser of a victim.                                                    |
| `email_verified` is `true`    | Our code                                                | An email that Google did not confirm.                                                                                                    |
| `sub` as the ID of a person   | Our code                                                | An email can change or move to another person. Google says: do not use the email as an identifier. `user_identity` stores `sub` already. |

**The nonce.** The cookie holds a random token of 32 bytes. The nonce for Google is the SHA-256 hash of it. So the back app needs no table: it hashes the cookie and compares the result with the nonce in the ID token. A script on the page sees the nonce, but not the cookie (`HttpOnly`).

```ts
const ticket = await this.google.verifyIdToken({ idToken, audience: this.clientId });
const claims = ticket.getPayload();
if (!claims || claims.nonce !== nonceOf(cookie) || claims.email_verified !== true) {
  throw new UnauthorizedException(); // no details for the browser
}
```

Rules for the code. Rules 1 to 3 come from a test of `google-auth-library` 11.4.1 with our own signed tokens:

1. **Check the nonce and `email_verified` ourselves.** `verifyIdToken()` accepted a token with a wrong nonce and one with `email_verified: false`.
2. **The app does not start without `GOOGLE_CLIENT_ID`** (SEC-07.3). With no client ID, `verifyIdToken()` accepted a token for another site.
3. **Never log the error text of the library.** It can have the whole ID token or the email in it. Log only our own reason, for example `google token refused`.
4. The library gets the public keys of Google through `safeFetch()` (its option `fetchImplementation`), and `www.googleapis.com` goes into `ALLOWED_HOSTS`. It keeps the keys for the time that Google allows.
5. Both requests are a `POST` with a JSON body from our own page. So `CrossSiteGuard` and `JsonBodyGuard` protect them with no exception.
6. After the sign-in, the front app opens `next` through `safeRedirectPath()` (SEC-03.7).
7. Each error shows one text on the page: `Google sign-in did not work. Try again.` The page then gets a new nonce.
8. A small Client Component loads the script of Google, only on `/sign-in` and `/sign-up`.
9. No One Tap (the box that opens by itself). Google suggests it too, but the MVP does not need it.

### 4.2 The same email in both methods

A person can make an account with a password today and click "Continue with Google" next month. They expect one account. But joining two accounts by the email is also a known way to steal an account. So the app joins them only when Google really owns the mailbox.

```mermaid
flowchart TD
  S(["profile from Google"]) --> A{"email_verified<br/>is true?"}
  A -- "yes" --> B{"sub is in<br/>user_identity?"}
  A -- "no" --> X1(["error text"])
  B -- "yes" --> R1(["sign in"])
  B -- "no" --> C{"an account with a password<br/>has this email?"}
  C -- "yes" --> D{"Google owns<br/>the mailbox?"}
  C -- "no" --> N["make a new<br/>customer"]
  N --> R3(["sign in"])
  D -- "yes" --> J["add the identity<br/>to this customer"]
  D -- "no" --> X2(["sign in with<br/>the password"])
  J --> E["add the job of<br/>a notice email"]
  E --> R2(["sign in"])
```

**Google owns the mailbox** in two cases: the address ends with `@gmail.com`, or the ID token has `email_verified: true` and the claim `hd` (a company mailbox in Google Workspace). For every other address, Google checked the email one time in the past, and the mailbox can have a new owner today. Google itself advises to ask for a password in this case.

Why the join is safe: a password account exists only after a code from the same mailbox (§6.1). An attacker cannot prepare one for the email of a victim.

More rules:

- An account with the role `admin` never joins by itself.
- The other direction does not join: a person with only a Google sign-in who asks for a code gets the email "You sign in with Google", with no code.
- A Google sign-in updates `app_user.email` today. For an account with a password it must not, else the two emails become different.
- The steps "find" and "make" run in one transaction with a lock on the email. Two first sign-ins at the same time then make one customer.
- This changes the spec `user-account`: today the same email of another identity always makes another customer.

### 4.3 The script of Google on our pages

This is the price of the button. Our rules allow no script from another site today, so the Google change needs these exceptions:

| Rule today                                                   | Change                                                                                                                                                          | Why                                                                       |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| SEC-04.14: the authorization code flow with PKCE and `state` | Exception for the button of Google: an ID token with a nonce                                                                                                    | The token goes to the page by JavaScript, never in an address.            |
| SEC-06.10: a script from another site has `integrity`        | Exception for `https://accounts.google.com/gsi/client`                                                                                                          | Google changes the file, so a fixed hash breaks it. We trust Google here. |
| SEC-05.8: strict CSP                                         | Add `https://accounts.google.com/gsi/` to `frame-src` and `connect-src`, and `https://accounts.google.com/gsi/style` to `style-src`. The script gets our nonce. | The button is a frame of Google.                                          |
| SEC-05.9: `Cross-Origin-Opener-Policy: same-origin`          | `same-origin-allow-popups`                                                                                                                                      | With `same-origin`, the window of Google stays blank.                     |

- **The new headers go on all pages, not only on `/sign-in`.** Next.js changes the page with no new document, so the headers of the first page stay. A person who opens `/` and then clicks `Sign in` still has the headers of `/`. The script itself loads only on the two sign-in pages.
- **An ad blocker can stop the script.** When the button does not come in 5 seconds, the page shows: `The Google button did not load. Turn off the ad blocker for this page, or use your email.` Email and password always work.
- **Privacy:** Google sees the visit of the sign-in page before the click. The privacy policy must say it.
- **Not tested yet:** the script needs the real site of Google. Google also adds styles to our page, and our strict `style-src` can block some of them. So the first step of the front change is a small test page on a PC, with `CSP_MODE=enforce`.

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
- Each sign-in, also the first one after an email code, makes a new token and deletes the old session of this browser (SEC-04.9). So an attacker cannot give a victim a known token (session fixation).
- **Sign-out has a gap today.** `endSession()` deletes only the cookie. The sign-in change must also call `POST /auth/sign-out`, which deletes the row (SEC-04.7). A stolen copy of the cookie then stops too.
- The settings get a button `Sign out on all devices`.

## 6. Email and password

### 6.1 New account

The first page asks **only for the email**. The second page asks for the code. When the code is correct, the same page shows the field for the password.

```mermaid
sequenceDiagram
  actor U as Person
  participant B as Browser
  participant A as Back app
  participant D as PostgreSQL
  participant W as Worker
  participant M as Mailbox

  U->>B: type the email
  B->>A: POST /auth/email-code (email)
  A->>D: save a row and a job, no look at the accounts
  A-->>B: 202 + cookie __Host-email-code (15 minutes)
  B-->>U: "If the address is correct, you get an email"
  W->>D: look for the account, make a code, save its HMAC
  W->>M: email with the code 1234 5678
  U->>M: read the code
  U->>B: paste or type the code
  B->>A: after the last digit: POST /auth/check-code + cookie
  A->>D: count the try, check the code (§6.2)
  A-->>B: 200 + new cookie __Host-email-code
  B-->>U: field for the password
  U->>B: type a new password
  B->>A: POST /auth/set-password (password) + cookie
  A->>D: create the customer
  A-->>B: cookie __Host-session
  B-->>U: signed in
```

**Why the password comes after the code, not before it.** With a password in the first form, an attacker signs up with the email of a victim and their own password. The victim gets the email and confirms it, and the attacker has a password for the account of the victim. This attack has the name "account pre-hijacking". A study of 75 popular sites in 2022 found at least 35 with a hole of this type. In this flow, no account and no password exist before the code is correct.

The worker chooses the email:

| The address has            | Email                                                          |
| -------------------------- | -------------------------------------------------------------- |
| No account                 | Code for a new account.                                        |
| An account with a password | Code for a new password (restore, §7).                         |
| Only a Google sign-in      | "You sign in with Google", with a link to `/sign-in`. No code. |

### 6.2 Check of the code

There are two requests: one for the code, one for the password. So the person sees at once that the code is correct, and a bad password never uses up a try of the code.

**Request 1: the code.**

```mermaid
flowchart TD
  S(["POST /auth/check-code"]) --> A{"exactly 8 digits?"}
  A -- "yes" --> B[("count one try on<br/>the row of the cookie")]
  A -- "no" --> X1(["400, no try used"])
  B --> C{"row is open and has<br/>tries left?"}
  C -- "yes" --> D{"HMAC of the code<br/>is equal?"}
  C -- "no" --> X2(["400, wrong or<br/>too old"])
  D -- "yes" --> E["mark the code as checked,<br/>make a new flow token"]
  D -- "no" --> X3(["400, wrong or<br/>too old"])
  E --> R(["200 + new cookie,<br/>15 minutes"])
```

The try is counted **before** the comparison, in **one** SQL statement. So 100 parallel requests cannot get more than 5 tries:

```sql
UPDATE email_code
SET tries = tries + 1
WHERE flow_hash = $1 AND checked_at IS NULL AND expires_at > now() AND tries < 5
RETURNING id, code_hash;
```

The text for a wrong, an old and a used code is the same: `The code is wrong or too old. Check it or ask for a new code.`

**Request 2: the password.**

```mermaid
flowchart TD
  S(["POST /auth/set-password"]) --> A{"cookie has a row with<br/>a checked code?"}
  A -- "yes" --> B{"password passes<br/>the rules of §6.4?"}
  A -- "no" --> X1(["400, ask for<br/>a new code"])
  B -- "yes" --> C["Argon2id of the<br/>new password"]
  B -- "no" --> X2(["400, type another<br/>password"])
  C --> D["transaction: mark the row as used,<br/>save the password"]
  D --> E{"new account?"}
  E -- "yes" --> R1(["200 + session"])
  E -- "no" --> R2(["200, no session,<br/>§7"])
```

- After request 1, the cookie gives only one right: to set the password of this email, one time, in 15 minutes. It is not a session. OWASP describes the same: a limited session that permits only the new password.
- The new flow token has the same reason as the new session token at a sign-in (SEC-04.9): a token from before the check gets no new right.
- The transaction marks the row with `used_at IS NULL` in the `WHERE`, so two requests at the same time cannot both win.

### 6.3 Why each step

| Step                                                                       | Problem that it solves                                                                                                                                                                        |
| -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The API only saves a row. The worker looks for the account.                | The answer and its time are the same for each email. Nobody can learn who has an account.                                                                                                     |
| The code works only with the cookie of the browser.                        | An attacker cannot try codes for the flow of another person, and cannot use up the 5 tries of that person.                                                                                    |
| 8 digits, not 6.                                                           | An attacker can start a flow of their own for the email of a victim and guess. With the limits below, one year of guessing opens an account with a chance of 0.02%. With 6 digits it is 1.8%. |
| 5 tries for each code, 3 codes an hour and 10 a day for each address.      | These limits make the number above: 50 tries a day at most.                                                                                                                                   |
| The database holds an HMAC with the secret `AUTH_CODE_SECRET`.             | 8 digits have only 100 million values. A plain hash of them is broken in seconds. Without the secret, a stolen backup gives no code.                                                          |
| The worker makes the code, and the job has only the ID of the row.         | The code is in no queue table and in no log.                                                                                                                                                  |
| The email goes to the address **from the database**, if an account exists. | The typed address can look the same and be another one, for example with an accent. In 2026, Better Auth had this hole (CVE-2026-150674).                                                     |
| The email says: "Never tell this code to anybody."                         | A code can be asked for by phone or by a fake page. No site can fully stop this. A link has less of this risk (below).                                                                        |
| Over the limit, the answer is the same and no email goes out.              | Nobody can fill the mailbox of another person, and the answer tells nothing.                                                                                                                  |

The cost of the limit: a person who attacks an address for a whole day also stops the code emails to it for this day. The sign-in with the password still works.

**Code or link?** The developer chose the code (2026-12-30). Both are safe when they are built well.

|                                   | Code (chosen)                | Link                                 |
| --------------------------------- | ---------------------------- | ------------------------------------ |
| Email on the phone, app on the PC | Works: type 8 digits         | Opens on the phone                   |
| A mail service opens each link    | No problem                   | The page must not use up the token   |
| Guessing                          | Possible, so it needs limits | Impossible (32 random bytes)         |
| Fake page asks for it             | A person can type it there   | Harder: the link opens only our site |

The rules allow a code: OWASP asks for 6 to 12 digits, NIST for 6 or more and at most 24 hours by email. SEC-04.12 asks for a random token of 32 bytes, so its text needs a small change: "or a code of 8 digits with 5 tries, tied to a flow token of 32 bytes".

### 6.4 How to store a password

| Rule                | Value                                                                                                                                                         |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Function            | Argon2id: 19 MiB of memory, 2 passes, 1 lane (OWASP minimum). Salt of 16 random bytes for each password.                                                      |
| Code                | `crypto.argon2()` of Node.js (since 24.7, the project uses 26). No new package.                                                                               |
| Cost                | 23 ms for one hash in a cloud container with Node 26.14. Measure it again on the server. Four hashes at the same time use about 76 MiB of its 2 GB of memory. |
| Stored text         | The parameters, the salt and the hash. After a change of the parameters, the next sign-in writes a new hash.                                                  |
| Length              | 15 to 128 characters. No rules such as "one digit". No change by date. Paste works.                                                                           |
| Known bad passwords | Ask the free Pwned Passwords API with the first 5 characters of the SHA-1 hash. The password does not leave the back app.                                     |

**15 characters, not 8.** SEC-04.8 has 8 as the minimum. The final NIST SP 800-63B-4 asks for 15 when the password is the only proof, and OWASP says the same. Passwords are now in the MVP, so I recommend to change the rule with the password change (section 12).

If the Pwned Passwords API does not answer, the app accepts the password and logs a warning. This check is a help, and its failure must not stop a password restore.

### 6.5 Emails of the sign-in

The mailer of the digest has all the main parts. "Reuse" means no change.

| Part                                             | State                                                                                                                                                                              |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `EmailSender`, `EmailError`, `ResendEmailSender` | Reuse                                                                                                                                                                              |
| Queue, worker, alert `email.stopped`             | Reuse, with a new queue `auth-email`                                                                                                                                               |
| `escapeHtml()`, the look of the digest template  | Reuse, with new short templates                                                                                                                                                    |
| Webhook for returned emails                      | Reuse. It turns off the digest of the address.                                                                                                                                     |
| Sender                                           | **New:** `Houndex <sign-in@account.houndex.online>`. A spam complaint about a digest then does not hurt the codes. You add the domain in Resend and its DNS records in Cloudflare. |
| Resend API key                                   | **Change:** the key of today can send only from `digest.houndex.online`. Make one "sending only" key for all domains.                                                              |
| Unsubscribe headers                              | Not here. The person asked for this email.                                                                                                                                         |

- **Emails:** code for a new account, code for a new password, "You sign in with Google", "Your password was changed", "Google was added to your account".
- **Repeat after an error:** each try makes a new code and uses a new idempotency key (`email-code/<row ID>/<try>`). Two repeats at most, and none after the 15 minutes.
- **Wrong addresses:** before the send, the worker checks that the domain can get emails (MX record). Resend can stop an account when more than 4% of the emails come back.
- **Development:** with no `RESEND_API_KEY`, `LogEmailSender` logs only the subject. The code must not be in the log, so in development the worker writes the email to a file in a folder that Git ignores. In production, a missing key is an error in the log and an alert, never a file.

**The daily limit is the main risk.** The free plan gives 100 emails a day for all types together. The digest runs at 19:00 in Kyiv and can use all that is left. After it, no code goes out until 02:00 (03:00 in summer), when the limit starts again. So the digest gets its own limit of 60 emails a day, and 40 stay for the sign-in and the alerts to the developer. When this is not enough, the paid plan costs $20 a month for 50,000 emails (checked on 2026-12-28). The Google sign-in needs no email and always works.

### 6.6 Sign-in with the password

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
- No code by email here. A code at each sign-in uses up the limit of the emails, and NIST does not accept email as a second factor.

### 6.7 Copy, paste and automatic check

The person must not have to remember 8 digits. Three things help: the code is easy to copy, the field takes it in each form, and the page checks it with no click.

**In the email: how to copy the code**

| Way                                                     | Possible?                                                                                                                                                                                                              |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Our own "Copy" button in the email                      | **No.** A button needs JavaScript, and most mail apps remove it or block the email.                                                                                                                                    |
| "Copy code" button of the Gmail app                     | **Yes, made by Gmail.** Since September 2026 the Gmail app on Android and iOS shows it under the subject. Gmail on the web does not have it yet. Google has not published how it finds a code, so we can only test it. |
| Suggestion of the iPhone                                | **Yes, made by Apple.** Since iOS 17, Safari offers a code from the app Mail, when the field has `autocomplete="one-time-code"`.                                                                                       |
| One click selects the whole code                        | **Yes, in a part of the mail apps** (`user-select: all`). In the others, a double click or a long press selects it.                                                                                                    |
| A button that opens a Houndex page with a "Copy" button | Possible, but **not used**. The code would be in an address, it needs more clicks, and it teaches people to click links in such emails.                                                                                |

So the email does this:

```html
<span style="font:32px monospace; -webkit-user-select:all; user-select:all">
  1234<span style="padding-left:12px">5678</span>
</span>
```

The person sees `1234 5678`, but the gap is a style and not a space. With a real space, a double click selects only `1234` (tested in Chromium). With the style, it selects all 8 digits.

The subject has no code, because a locked screen can show it.

**Is the copy safe?** Yes, for this code. Other apps can see the clipboard, and Windows can keep a history of it. But the code alone opens nothing:

- It works only together with the cookie `__Host-email-code` of the browser that asked for it. JavaScript on the page cannot read this cookie (`HttpOnly`).
- It works one time and for 15 minutes. An old code in the clipboard history is useless.
- Android 10 and newer lets only the app on the screen, or the keyboard, read the clipboard.

The page never reads the clipboard by itself. It uses only the normal paste of the person.

**On the page: the field**

| Rule                                                                 | Reason                                                                                 |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| One field, not 8 small ones                                          | Paste and the suggestion of the phone work with no extra code.                         |
| `type="text"`, `inputmode="numeric"`, `autocomplete="one-time-code"` | The phone shows digits. `type="number"` can remove a zero at the start.                |
| No `maxlength="8"`                                                   | It cuts the pasted text `1234 5678` to `1234 567` (tested in Chromium).                |
| Spaces and dashes are removed before the check                       | `1234 5678`, `1234-5678` and `12345678` are the same code. The API gets only 8 digits. |
| With 8 digits, the field shows `1234 5678`                           | It looks the same as in the email, so it is easy to compare.                           |
| Letters or more than 8 digits                                        | The page shows a text and sends nothing.                                               |

**The automatic check**

```mermaid
flowchart TD
  S(["the text in the<br/>field changes"]) --> A["remove spaces<br/>and dashes"]
  A --> B{"exactly 8 digits?"}
  B -- "yes" --> C{"same code as in<br/>the last check?"}
  B -- "no" --> W1(["wait, send nothing"])
  C -- "yes" --> W2(["send nothing"])
  C -- "no" --> D["lock the field,<br/>POST /auth/check-code"]
  D --> E{"code is correct?"}
  E -- "yes" --> R1(["show the field for<br/>the password"])
  E -- "no" --> R2(["unlock the field, show<br/>the error, keep the text"])
```

- **It costs one try for each complete code, not for each digit.** The person has 5 tries, and the same wrong code is not sent two times.
- **It does not help an attacker.** The server counts the tries, so it makes no difference if a click or a script sends the code.
- The locked field stops a second request while the first one runs.
- When the network fails, the page does not repeat the request by itself. The button `Check the code` sends it again.
- The button `Check the code` is always on the page, and a text before the field tells: `We check the code after the last digit.` The accessibility rules (WCAG) see a form that sends itself with no warning as an error. A screen reader also reads the result.

## 7. Password restore (the person forgot it)

The person clicks "Forgot password" and types the email. From here, it is the flow of §6.1: the same endpoints, the same page, the same check of the code. One flow is easier to test than two. The end is different:

```mermaid
flowchart TD
  S(["password is accepted (§6.2),<br/>the account exists"]) --> T["start a transaction"]
  T --> A["mark the row as used"]
  A --> B["save the hash of<br/>the new password"]
  B --> C["delete all sessions, end<br/>the other codes"]
  C --> D["add the job of<br/>the notice email"]
  D --> E["commit"]
  E --> R(["200, no session,<br/>page Sign in"])
```

| Step                                                 | Problem that it solves                                                                 |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------- |
| All sessions end.                                    | If a thief had a session, it stops now (SEC-04.10).                                    |
| No automatic sign-in after it.                       | OWASP asks for it. The person proves that they know the new password.                  |
| The notice email goes to the owner.                  | The owner sees a change that they did not make. NIST asks for it.                      |
| A request for a code changes nothing in the account. | The old password works until the new one is saved. Nobody can lock out another person. |

**The person lost the mailbox too.** No restore exists. The support does not change an email or a password by hand: this is the easiest way to steal an account with a good story. For a Google sign-in, Google restores the access.

## 8. Password reset (the person knows it)

The form is in the settings and asks for the current password. A session alone is not enough: it can be an open computer or a stolen cookie.

```mermaid
flowchart TD
  S(["PUT /me/password"]) --> A{"has a session?"}
  A -- "yes" --> B{"current password<br/>is correct?"}
  A -- "no" --> X1(["401"])
  B -- "yes" --> C{"new password passes<br/>the rules of §6.4?"}
  B -- "no" --> X2(["400, counts as<br/>a wrong try"])
  C -- "yes" --> D["save the new hash"]
  C -- "no" --> X3(["400"])
  D --> E["delete all sessions, end<br/>the open codes"]
  E --> F["make a new session<br/>for this browser"]
  F --> G["add the job of<br/>the notice email"]
  G --> R(["204 + new cookie"])
```

- The hash, the sessions and the codes change in one transaction (SEC-10.4).
- The person stays signed in here, with a new token. All other devices are signed out.
- **Not in the MVP:** a password for an account that has only Google, and a change of the email. Both need more flows. For the email change: the current password, a code to the new address and a notice to the old one.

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
- The admin signs in only with Google, and this Google account has the 2-step verification. A password must not open an admin account.
- The admin session is short (§5.3).
- The sign-in change deletes `DevAdminVerifier`, `DEV_ADMIN_TOKEN` and the button of the developer.

### 9.5 Token of an AI agent (MVP-14, later)

It follows the same rules: 32 random bytes, only the hash in the database, shown one time. It opens only the read endpoints of MCP, has its own limit and never works as a session.

## 10. Common security problems and solutions

"Exists" means that the code is on `development` now. "New" means that the sign-in changes must add it.

| #   | Problem                                                                                                                           | Solution                                                                                                                                                                               | State         | Rule                 |
| --- | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | -------------------- |
| 1   | **Stolen password list of another site** (credential stuffing)                                                                    | Limits, Pwned Passwords check, 15 characters (§6.4).                                                                                                                                   | New           | SEC-04.4, SEC-04.8   |
| 2   | **Guessing** of a password                                                                                                        | 5 tries a minute for each IP address and each email. After 10 wrong tries in a row, the wait grows from 1 to 15 minutes. After 100, only a restore opens the password again.           | New           | SEC-04.4             |
| 3   | **Learning who has an account** (enumeration)                                                                                     | Same text, same status and same time in the sign-in, the sign-up and the restore (§6.3, §6.6).                                                                                         | New           | SEC-04.3, SEC-04.12  |
| 4   | **XSS steals the session**                                                                                                        | `HttpOnly` cookie, React text, `SafeHtml`, strict CSP. The front image sets `CSP_MODE=enforce`.                                                                                        | Exists        | SEC-04.6, SEC-05.8   |
| 5   | **CSRF:** another site sends a request with the cookie                                                                            | `SameSite=Lax`, JSON body only, `Sec-Fetch-Site` check, no `GET` that changes data.                                                                                                    | Exists        | SEC-01.10 to 01.12   |
| 6   | **Session fixation**                                                                                                              | New token at each sign-in, `__Host-` cookie.                                                                                                                                           | New           | SEC-04.9, SEC-04.11  |
| 7   | **Stolen cookie works for months**                                                                                                | Idle and absolute time on the server, sign-out deletes the row, sign-out on all devices.                                                                                               | New           | SEC-04.7, SEC-04.13  |
| 8   | **Stolen database**                                                                                                               | Hashes of the tokens, HMAC of the codes, Argon2id for the passwords, no Google tokens.                                                                                                 | New           | SEC-04.2, SEC-04.12  |
| 9   | **Account pre-hijacking**                                                                                                         | No account before the code is correct (§6.1). A Google sign-in joins a password account only when Google owns the mailbox (§4.2).                                                      | New           | SEC-04.14            |
| 10  | **Reading data of another person** by a changed ID                                                                                | Owner in the query, `404`.                                                                                                                                                             | Exists        | SEC-01.1, SEC-01.2   |
| 11  | **Open redirect:** `?next=https://evil.example`                                                                                   | `safeRedirectPath()` and `signInTarget()`.                                                                                                                                             | Exists        | SEC-03.7             |
| 12  | **Front-only check:** a header or a direct call goes around the page guard                                                        | The back app checks each request. Pages call `requireSession()`, not the proxy.                                                                                                        | Exists        | SEC-01.3, SEC-01.6   |
| 13  | **All customers share one rate limit.** The front server calls `GET /me` for each page, so the back app could see one IP address. | The front server passes on the address of the visitor in `X-Forwarded-For` (change `261226-1419`). Caddy takes this address only from Cloudflare.                                      | Exists        | SEC-09.1, SEC-09.8   |
| 14  | **Limit goes around with IPv6**                                                                                                   | `@nestjs/throttler` 6.8 counts a `/64` network as one address.                                                                                                                         | Exists        | SEC-09.1             |
| 15  | **Private answer in a cache**                                                                                                     | `Cache-Control: no-store` on each answer of `/auth/*`, `/me` and the data of a customer. The back app does not set it today.                                                           | New           | –                    |
| 16  | **Secrets in the log**                                                                                                            | Log the event, the user ID and the ID of the row. Never the token, the cookie, the password or the code. The errors of `google-auth-library` can have the ID token in the text (§4.1). | New events    | SEC-10.5, SEC-10.6   |
| 17  | **Many emails to a victim** (email bombing)                                                                                       | 3 codes an hour and 10 a day for each address. Over the limit, the answer is the same and no email goes out.                                                                           | New           | SEC-04.4             |
| 18  | **Guessing of an email code**                                                                                                     | 8 digits, 5 tries, the cookie of the browser, the limits of §6.3. The automatic check does not change this: the server counts.                                                         | New           | SEC-04.4, SEC-04.12  |
| 19  | **Somebody uses up the daily limit of the emails**, so nobody gets a code                                                         | Limit for each IP address, a separate limit for the digest, an alert. If it happens: Cloudflare Turnstile (a check against bots) on the form. The Google sign-in still works.          | New           | SEC-09.1             |
| 20  | **A person gives the code to a fake page or a caller**                                                                            | The text in the email, the notice email after a change. Only passkeys stop it fully (section 12).                                                                                      | New           | –                    |
| 21  | **Another app reads the code from the clipboard**                                                                                 | The code does not work without the cookie of the browser. One use, 15 minutes (§6.7).                                                                                                  | New           | SEC-04.12            |
| 22  | **A signed token of another site** opens an account here                                                                          | `aud` must be our client ID, and the app does not start without it (§4.1).                                                                                                             | New           | SEC-04.14            |
| 23  | **The victim works in the account of the attacker** (login CSRF)                                                                  | The nonce belongs to the cookie of the browser, `Sec-Fetch-Site` check.                                                                                                                | New           | SEC-01.10, SEC-04.14 |
| 24  | **A changed script of Google runs on our pages**                                                                                  | We trust Google. Only the two sign-in pages load it. The session cookie is `HttpOnly`.                                                                                                 | Accepted risk | SEC-06.10            |

## 11. Data, endpoints and changes

### 11.1 Tables

`app_user` and `user_identity` exist. The other three are new.

```mermaid
erDiagram
  app_user ||--o{ user_identity : "signs in with"
  app_user ||--o{ user_session : "has"
  app_user ||--o| password_credential : "can have"
  app_user |o--o{ email_code : "gets"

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
  email_code {
    uuid id PK
    char flow_hash UK "SHA-256 of the cookie"
    varchar email
    uuid user_id FK "null: new account"
    char code_hash "HMAC, null: not sent"
    int tries
    timestamptz sent_at
    timestamptz checked_at "code was correct"
    timestamptz expires_at
    timestamptz used_at
  }
```

- Each `user_id` has `ON DELETE CASCADE`, so `DELETE /me` also deletes the sessions, the password and the codes.
- `app_user.email` stays not unique (change `261223-0911`, UA3). The unique email of the password sign-in is in `password_credential`.
- The daily maintenance job of the worker deletes the expired rows. It keeps the codes for one day, because the limits count them.

### 11.2 Endpoints

| Endpoint                  | Session                                  | Limit                                                                          |
| ------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------ |
| `POST /auth/google/nonce` | no                                       | 20 a minute for each IP address                                                |
| `POST /auth/google`       | no, only the cookie of the nonce         | 20 a minute for each IP address                                                |
| `POST /auth/email-code`   | no                                       | 5 a minute for each IP address; 3 emails an hour and 10 a day for each address |
| `POST /auth/check-code`   | no, only the cookie of the code          | 5 a minute for each IP address, 5 tries for each code                          |
| `POST /auth/set-password` | no, only the cookie after a correct code | 5 a minute for each IP address                                                 |
| `POST /auth/sign-in`      | no                                       | 5 a minute for each IP address and each email                                  |
| `POST /auth/sign-out`     | yes                                      | default                                                                        |
| `POST /auth/sign-out-all` | yes                                      | default                                                                        |
| `PUT /me/password`        | yes                                      | 5 a minute for each customer                                                   |

The Google routes have a higher limit than SEC-04.4: nobody can guess a password there, and many phones share one IP address.

### 11.3 Pages and config

| Page                           | Content                                                                                        |
| ------------------------------ | ---------------------------------------------------------------------------------------------- |
| `/sign-in`                     | The Google button, email and password, links to the two pages below                            |
| `/sign-up`, `/forgot-password` | One field: the email. Both call `POST /auth/email-code`. `/sign-up` also has the Google button |
| `/set-password`                | Step 1: the code and `Send a new code` (§6.7). Step 2, after a correct code: the new password  |

New env variables:

- `GOOGLE_CLIENT_ID`: the back app and the front app. It is not a secret. The front app reads it on the server and gives it to the button, so one image works on each site.
- `AUTH_CODE_SECRET`: 32 random bytes, the back app and the worker. It is a secret and goes into `/srv/houndex/secrets/app.env`.

### 11.4 Library

Decided on 2026-12-30: the button of Google with `google-auth-library` 11 for the check.

| Part                                           | Comes from                                                                                     |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Button, window, ID token                       | The script of Google (Google Identity Services)                                                |
| Signature, `iss`, `aud`, `exp` of the ID token | `google-auth-library`, made by Google                                                          |
| Random tokens, hashes, HMAC, Argon2id          | `node:crypto`                                                                                  |
| Sessions, email codes, passwords, limits       | Our own small code. It needs the tests of section 11.5 and a security review before the launch |

SEC-04.1 says: no own auth or crypto. All crypto here comes from Google and Node.js, but the flows of the codes and the passwords are ours. This is an accepted exception from the rule.

Why not the others (checked from 2026-12-24 to 2026-12-28):

| Option                                                           | Reason                                                                                                                                                                                                |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Redirect to Google with `google-auth-library` or `openid-client` | No script of Google on our pages, but more code of ours: redirect, callback, `state`, client secret. **This is the way back** if the button does not work with our CSP.                               |
| `@nestjs/passport` with `passport-google-oauth20`                | The last release of the Google package is from March 2019. `state` and PKCE are off by default and need a session store.                                                                              |
| Better Auth 1.7                                                  | Ready flows, but its routes do not go through the Nest guards, it needs its own tables, and it had serious holes in 2026 in the parts that we need (CVE-2026-150674, CVE-2026-53516; both are fixed). |
| Clerk, Auth0 and other services                                  | The data of the customers goes to another company.                                                                                                                                                    |

### 11.5 Tests that must fail first

Each change has the scenarios of SEC-00.1. These are the ones that people forget:

1. A copy of the cookie gives `401` after the sign-out, the restore and the reset.
2. Two parallel `POST /auth/set-password` after one correct code: one wins, one gives `400`.
3. With the rate limit off, 20 parallel wrong codes use 5 tries, and then the correct code gives `400`.
4. A correct code with the cookie of another browser gives `400`.
5. `POST /auth/set-password` before a correct code, or with the cookie from before the check, gives `400`.
6. A password that breaks the rules gives `400`, and the person can try another one with no new code.
7. `POST /auth/google` with no nonce cookie, or with the cookie of another browser, makes no session.
8. An ID token with a wrong signature, `aud`, `iss` or `nonce`, an old one, and one with `email_verified: false` make no session. The test signs its own tokens and gives its own public key, so it needs no Google.
9. `POST /auth/email-code` gives the same body and status for a known and an unknown email, and does not read `password_credential`.
10. A Google sign-in joins a password account with a `@gmail.com` address, and does not open one with another address and no `hd`.
11. No account and no password exist after `POST /auth/email-code` alone, and none after a correct code alone.
12. The digest stops at its own daily limit, and a code still goes out.
13. No log line and no job has the token, the cookie, the password or the code. This includes the log of a refused ID token.
14. Paste of `1234 5678`, `1234-5678` and `12345678` sends one request with `12345678`.
15. 7 digits send no request. The same wrong code again sends no second request.

Check by hand with real emails before the launch: Gmail (web, Android, iOS), Apple Mail and Outlook. Is the code easy to copy? Does the button "Copy code" of Gmail find it? Does the phone show the code as a phone number? Check the Google button in Chrome, Safari and Firefox, with `CSP_MODE=enforce`, and also after a click from `/` to `/sign-in`.

### 11.6 Plan

The Telegram part comes after these changes.

| Order | Change                                                                                                                                                                                                       | Needs                                  |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------- |
| 1     | Sessions: table, `DbSessionVerifier`, sign-out, times, `no-store`                                                                                                                                            | –                                      |
| 2     | Google sign-in in the back app. New text of SEC-04.14                                                                                                                                                        | 1, a client ID of Google (you make it) |
| 3     | Emails of the sign-in: templates, queue, file in development, limit of the digest                                                                                                                            | –                                      |
| 4     | Email codes, new account, password sign-in, restore, reset in the back app. New text of SEC-04.8 and SEC-04.12, and one-time codes are no longer "out of scope" in `security.md`                             | 1, 3                                   |
| 5     | Join of the Google and password accounts (§4.2)                                                                                                                                                              | 2, 4                                   |
| 6     | Front app: test page of the Google button first (§4.3), then the headers, the pages of §11.3, sign-out, password in the settings. Delete the developer session. New text of SEC-05.8, SEC-05.9 and SEC-06.10 | 2, 4                                   |

**What you prepare before the launch:**

1. In the Google Cloud Console: an OAuth client of the type "Web application" with the JavaScript origins `https://houndex.online`, `http://localhost` and `http://localhost:3001`, the link to the privacy page, and the status "In production". It needs no redirect address, and we do not use its secret.
2. In Resend and Cloudflare: the domain `account.houndex.online`, its DNS records and the new API key (§6.5).
3. In the privacy policy: Google (also the script on the sign-in pages), Resend and the emails of the sign-in.

## 12. Decisions for you

Decided on 2026-12-28: the two sign-in methods, the code only for the email and password method, and the sign-in before the Telegram part. Decided on 2026-12-30: a code and not a link, easy to copy and paste, with an automatic check; the Google button with `google-auth-library`, and our own code for the rest.

| #   | Question                                          | Recommendation                                                                             |
| --- | ------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| 1   | One account for both methods with the same email? | Yes, only when Google owns the mailbox (§4.2).                                             |
| 2   | 8 or 6 digits?                                    | 8. The chance to guess is 100 times smaller.                                               |
| 3   | Change SEC-04.8 from 8 to 15 characters?          | Yes. NIST and OWASP ask for 15 when the password is the only proof.                        |
| 4   | How long does a session live?                     | Customer 30 days, 7 days idle. Admin 24 hours, 1 hour idle.                                |
| 5   | How do we share the 100 emails a day?             | 60 for the digest, 40 for the sign-in and the alerts. The paid plan when it is not enough. |

**Better solution for later:** passkeys. The person signs in with a fingerprint or a PIN. There is no password and no code to steal, and a fake site cannot use the passkey. `security.md` has them out of scope now.

## 13. Sources

- OWASP cheat sheets: [Authentication](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html), [Forgot Password](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html), [Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html), [Password Storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html), [Credential Stuffing Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Credential_Stuffing_Prevention_Cheat_Sheet.html)
- Copy and paste of the code: ["Copy code" in Gmail](https://9to5google.com/2026/09/19/gmail-copy-code/), [codes from Mail in iOS 17](https://www.cultofmac.com/news/ios-17-autofill-verification-codes-safari-mail-app), [`user-select` in mail apps](https://www.caniemail.com/features/css-user-select/), [JavaScript in emails](https://www.beehiiv.com/blog/javascript-in-email), [clipboard of Android](https://microsoft.com/en-us/security/blog/2023/03/06/protecting-android-clipboard-content-from-unintended-exposure)
- Field for the code: [web.dev](https://web.dev/articles/sms-otp-form), [GOV.UK](https://design-system.service.gov.uk/patterns/confirm-a-phone-number), [WCAG: paste must work](https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html), [WCAG: a form that sends itself](https://www.w3.org/WAI/WCAG22/Techniques/failures/F36.html)
- NIST SP 800-63B-4: [passwords and limits](https://pages.nist.gov/800-63-4/sp800-63b/authenticators), [session times](https://pages.nist.gov/800-63-4/sp800-63b/aal), [recovery codes by email](https://pages.nist.gov/800-63-4/sp800-63b/events)
- Google button: [best practices](https://developers.google.com/identity/siwg/best-practices), [setup, CSP and COOP](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid), [JavaScript reference](https://developers.google.com/identity/gsi/web/reference/js-reference)
- OAuth and Google: [RFC 9700](https://datatracker.ietf.org/doc/html/rfc9700), [claims of the Google ID token](https://developers.google.com/identity/openid-connect/reference), [when Google owns the mailbox](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token), [status of the OAuth app](https://support.google.com/cloud/answer/15549945), [`google-auth-library`](https://github.com/googleapis/google-cloud-node)
- Account pre-hijacking: [study (USENIX Security 2022)](https://www.usenix.org/conference/usenixsecurity22/presentation/sudhodanan), [Microsoft overview](https://www.microsoft.com/en-us/msrc/blog/2022/05/pre-hijacking-attacks)
- Next.js: [authentication guide](https://nextjs.org/docs/app/guides/authentication)
- Node.js: [`crypto.argon2()`](https://nodejs.org/download/release/v26.14.0/docs/api/crypto.html#cryptoargon2algorithm-parameters-callback)
- [Pwned Passwords API](https://haveibeenpwned.com/API/v3)
- Better Auth: [advisories](https://advisories.gitlab.com/pkg/npm/better-auth/), [CVE-2026-150674](https://mallory.ai/stories/01a26b37-347f-7dae-8194-a7346052f109)
- Resend: [prices and limits](https://resend.com/pricing)
