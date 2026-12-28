# ConnectionBanner

A full-width amber strip above every page that tells the customer the app is offline or cannot reach the server.

## When to use

- It is already in the root layout (`app/layout.tsx`), above `{children}`. Do not add a second one.
- It shows a state of the whole app. For one area that cannot load, use ErrorBlock; for a page that cannot render, use ErrorScreen.

## What you supply

Nothing. It reads the connection status (`online`, `offline`, `server-unreachable`) from `@/lib/connection-status` with `useSyncExternalStore`, and renders nothing while online. The server render is always "online", so there is no hydration mismatch.

## Anatomy

- `role="status"` (polite): a state, not a failed action.
- Fill `warning-surface`, text `on-warning-surface` in `small`, centered, padding `space-2` by `space-4`. No border, no radius, no icon.
- Texts: "You are offline. Some data can be old." and the default message of `NETWORK_ERROR`, "Cannot reach the server. Try again later."

## Do and don't

- Do keep amber for this banner only.
- Don't add a close button: the banner goes away when the state ends.

The preview is a static rendition of the Tailwind classes `bg-amber-100 px-4 py-2 text-center text-sm text-amber-950 dark:bg-amber-900 dark:text-amber-50`.
