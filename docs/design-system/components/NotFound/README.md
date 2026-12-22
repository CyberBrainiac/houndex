# NotFound

The full-page screen of an unknown URL: the title "This page does not exist." and a link home.

## When to use

- Next.js shows it for an unknown URL and for `notFound()`. Call `notFound()` when a route's item does not exist (for example a vacancy ID with no vacancy).
- It writes no log entry: a wrong URL is not a bug.

## What you supply

Nothing. It is the default export of `app/not-found.tsx`.

## Anatomy

- The same `<main>` as ErrorScreen: a centered column that fills the free height, gap `space-6`, padding `space-8`, text centered.
- Picture: `assets/Illustrations/sad-dog-not-found.webp` at 240×180 (`hx-illustration`), `alt=""`.
- Title: `heading`.
- One text link, "Go to the home page" (underline, offset 4px, `focus-ring`). No CTA: a retry cannot help.

The preview shows the design template. The code today has no picture and no focus ring.
