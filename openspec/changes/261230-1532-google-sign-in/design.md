# Design — 261230-1532 Google sign-in in the back app

[`docs/auth-architecture.md`](/docs/auth-architecture.md) has the diagram of the whole flow, with the browser and Google.

## 1. Decisions

| ID   | Decision                                                                                                                                                                         | Reason                                                                                                                                                                                                 |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| GS1  | `POST /auth/google/nonce` returns `{ clientId, nonce }` and sets the cookie `__Host-google-nonce` with 32 random bytes for 1 hour. The nonce is the SHA-256 of the cookie value. | The ID token has the nonce, and only the right browser has the cookie. A stolen ID token does not work in another browser. No table is necessary.                                                      |
| GS2  | The client ID comes with the nonce, so the front app has no variable for it.                                                                                                     | One value in one place. The client ID is not a secret.                                                                                                                                                 |
| GS3  | `google-auth-library` checks the signature, `iss`, `aud` and `exp`. The back app then checks `nonce`, `email_verified` and `sub`.                                                | A test of version 11.4.1 showed: the library accepts a wrong nonce and `email_verified: false`.                                                                                                        |
| GS4  | The library gets the public keys of Google through `safeFetch()` (its option `fetchImplementation`). `www.googleapis.com` goes into `ALLOWED_HOSTS`.                             | Each outbound request follows SEC-08.1. The library keeps the keys for the time that Google allows.                                                                                                    |
| GS5  | The service gets the keys first, in a step of its own. A failure there gives `502`. A refused ID token gives `401`.                                                              | "Google does not answer" is not the fault of the person.                                                                                                                                               |
| GS6  | The log has only `google token refused` and the reason of §2. It never has the error text of the library.                                                                        | The text can have the whole ID token and the email (SEC-10.6).                                                                                                                                         |
| GS7  | `GOOGLE_CLIENT_ID` is optional. With no value, the two endpoints return `503`, and the library is not called.                                                                    | With no client ID, the library accepts an ID token of another site. The site and the tests must start without a Google account.                                                                        |
| GS8  | `signIn()` writes the email in lowercase. It does not save the name from Google: `ProviderProfile` loses the field `name`, and a new account has an empty name.                  | The email codes compare the emails. The app does not need the name, and a customer can write it in the settings (change `261230-1542`). A saved Google name also overwrites this text at each sign-in. |
| GS9  | SEC-04.14 gets an exception: the Google button gives an ID token with a nonce, and no authorization code.                                                                        | JavaScript gives the token to the page. It is never in an address, and it opens nothing at Google.                                                                                                     |
| GS10 | The body of `POST /auth/google` is `{ idToken, remember }`. `remember` goes to `SessionService.start()`.                                                                         | One checkbox of the page counts for both ways to sign in. A body with no choice gives `400`, so no session is long by accident.                                                                        |

Limits: 20 requests in 60 seconds for each IP address and each of the two endpoints. Nobody can guess an ID token, and many phones share one IP address.

## 2. Checks of the ID token

| Check                                                          | Who                                    | Reason in the log |
| -------------------------------------------------------------- | -------------------------------------- | ----------------- |
| Signature, `iss`, `aud`, `exp`                                 | `verifyIdToken({ idToken, audience })` | `token`           |
| `nonce` is the SHA-256 of the cookie value                     | `GoogleTokenService`                   | `nonce`           |
| `email_verified` is `true`, `email` has 254 characters at most | `GoogleTokenService`                   | `email`           |
| `sub` has 1–255 characters                                     | `GoogleTokenService`                   | `sub`             |

## 3. Shapes

```ts
// packages/shared/src/account.ts
export interface GoogleNonce { clientId: string; nonce: string }
export interface GoogleSignInResult { newAccount: boolean }
```

`UserAccountService.signIn()` returns `{ user: SessionUser, newAccount: boolean }`. The front app opens another page for a new account (change `261230-1540`).
