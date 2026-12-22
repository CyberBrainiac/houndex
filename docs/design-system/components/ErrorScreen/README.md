# ErrorScreen

The full-page screen of a page that cannot render: a title, "Try again", a link home and, for a Next server error, its Error ID.

## When to use

- It is the screen of `app/error.tsx` (inside the root layout) and `app/global-error.tsx` (when the layout itself throws). Feature code does not render it.
- For one area that cannot load, use ErrorBlock. For an unknown URL, NotFound shows.

## What you supply

- `error: unknown`: the thrown value. It can be a value that is not an `Error`.
- `retry: () => void`: the `retry` of Next.js; it loads the data again and renders again.

It reports the error once with `reportClientError(error, "boundary")`.

## Anatomy

- `<main>`: a centered column that fills the free height, gap `space-6`, padding `space-8`, text centered.
- Picture: `assets/Illustrations/sad-dog-error.webp` at 240×180 (`hx-illustration`), `alt=""`.
- Title: `heading`, "Something went wrong."
- Actions: a wrapping row with gap `space-4`. The regular CtaButton with `paw-bean` and `press` ("Try again") and a text link ("Go to the home page", underline, offset 4px). Both get the `focus-ring`.
- Error ID: `small` in `muted`, "Error ID: <digest>", only when Next gives a digest.

## Do and don't

- Never show the message, the name or the stack of the error: they are for the developer.

The preview shows the design template. The code today has no picture, a plain button, no focus ring and Arial text: see "Differences from the code" in the system README.
