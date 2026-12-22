# NotFound

The full-page screen of an unknown URL: the title "This page does not exist." and a link home.

## When to use

- Next.js shows it for an unknown URL and for `notFound()`. Call `notFound()` when a route's item does not exist (for example a vacancy ID with no vacancy).
- It writes no log entry: a wrong URL is not a bug.

## What you supply

Nothing. It is the default export of `app/not-found.tsx`.

## Anatomy

- The same `<main>` as ErrorScreen: a centered column that fills the free height, gap `space-6`, padding `space-8`, text centered.
- Title: `heading`.
- One text link, "Go to the home page" (underline, offset 4px). No button: a retry cannot help.

The preview is a static rendition of `flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center`, `text-2xl font-semibold` and `underline underline-offset-4`.
