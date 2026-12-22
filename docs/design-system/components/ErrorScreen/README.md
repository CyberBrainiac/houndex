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
- Title: `heading`, "Something went wrong."
- Actions: a wrapping row with gap `space-4`. The regular primary button ("Try again": `body`, padding `space-2` by `space-4`, `radius-md`, `action` / `on-action`, `action-hover`) and a text link ("Go to the home page", underline, offset 4px).
- Error ID: `small` in `muted`, "Error ID: <digest>", only when Next gives a digest.

## Do and don't

- Never show the message, the name or the stack of the error: they are for the developer.
- Known issues: `muted` is 4.1:1 in dark; the dark hover is 2.0:1; the screen renders in Arial until `<body>` gets `font-sans`.

The preview is a static rendition of `flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center`, `text-2xl font-semibold`, the button `rounded-md bg-zinc-900 px-4 py-2 text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-black`, the link `underline underline-offset-4` and `text-sm text-zinc-500`.
