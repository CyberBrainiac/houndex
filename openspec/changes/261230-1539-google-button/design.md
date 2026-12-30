# Design — 261230-1539 Google button on the sign-in page

## 1. Decisions

| ID   | Decision                                                                                                                                                                                          | Reason                                                                                                                                                             |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| GB1  | NEW Client Component `GoogleButton` in `features/sign-in/`. It gets the nonce, loads `https://accounts.google.com/gsi/client` and calls `google.accounts.id.initialize()` and `renderButton()`.   | The way of Google for websites. The package has no npm version, so the script comes from Google.                                                                   |
| GB2  | The component adds the script with `document.createElement('script')` and the nonce of the page (`document.querySelector('script[nonce]')?.nonce`). Only this component loads it.                 | The policy permits a script with the nonce. No other page loads code of Google.                                                                                    |
| GB3  | The options are `ux_mode: 'popup'`, `auto_select: false`, the text `continue_with` and the language `en`. No One Tap.                                                                             | The person starts the sign-in. The app is in English.                                                                                                              |
| GB4  | When the button does not come in 5 seconds, the page shows a text (§2). After each error, the component gets a new nonce.                                                                         | An ad blocker can stop the script. A nonce is only for 1 hour.                                                                                                     |
| GB5  | After the sign-in, the component opens the target with `window.location.assign()`.                                                                                                                | A full page load removes the data of the old session from the memory.                                                                                              |
| GB6  | The policy gets `frame-src https://accounts.google.com/gsi/`, the same address in `connect-src`, and `https://accounts.google.com/gsi/style` in `style-src`. `script-src` does not change.        | The addresses of the Google documentation, and no more.                                                                                                            |
| GB7  | `Cross-Origin-Opener-Policy: same-origin-allow-popups` and the policy of GB6 are on all pages.                                                                                                    | With `same-origin`, the Google window stays blank. Next.js opens `/sign-in` from another page with no new document, so the headers of the first page stay.         |
| GB8  | `signInTarget(next, fallback)` gets a second parameter. The page gives 2 targets to the button: for a customer and for a new account. With no `next`, a new account opens `/search-requests/new`. | An empty list of vacancies does not help a new customer.                                                                                                           |
| GB9  | `isDevSessionOn()`, `startDevSession()` and the button `Continue as the developer` stay, below the Google button.                                                                                 | The developer and the tests open the admin pages with no Google account. Production never has the button.                                                          |
| GB10 | NEW `RememberChoice`: one checkbox above the ways to sign in. It is on at the start. Each sign-in of the page sends its value as `remember`. The help text is in §2.                              | Most people use their own device. A person at a shared computer turns it off. The choice does not end the session of Google in this browser, so the text tells it. |

SEC-06.10 gets an exception for this one script: Google changes the file, so a fixed `integrity` hash breaks the sign-in.

**If the check of group 0 fails:** stop, and ask the developer. The way back is the redirect to Google with `google-auth-library` (`docs/auth-architecture.md` §11.4).

## 2. Texts of the page

| State                                 | Text                                                                                                             |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Checkbox                              | `Remember me on this device` with the help `Turn it off on a shared computer, and sign out of Google there too.` |
| The button does not come in 5 seconds | `The Google button did not load. Turn off the ad blocker for this page and try again.`                           |
| `503` of the nonce                    | `Google sign-in is not available now.`                                                                           |
| `401` of the sign-in                  | `Google sign-in did not work. Try again.` (the message of the back app)                                          |
| `409` of the sign-in                  | The message of the back app (change `261230-1538`)                                                               |
| Another error                         | The text of `getErrorMessage()`                                                                                  |

## 3. Shapes

```tsx
export interface GoogleButtonProps {
  /** Opens after the sign-in of a customer. */
  target: string;
  /** Opens after the first sign-in of a new account. */
  newAccountTarget: string;
  /** The choice of the checkbox at the time of the click. */
  remember: boolean;
}
```

The types of `window.google` are in NEW `features/sign-in/google-identity.d.ts`, with only the 2 functions that the component calls.
