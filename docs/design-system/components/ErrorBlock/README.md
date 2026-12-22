# ErrorBlock

Shows the message of an error, and an optional "Try again" button, in place of data that did not load.

## When to use

- One part of the page cannot load its data: a vacancy list, a company card. Put the block where the data would be.
- Not for a problem of a form field (inline message), a state of the whole app (ConnectionBanner) or a page that cannot render (ErrorScreen).

## What you supply

- `error: unknown`: the caught value, usually the `error` of a React Query query. The text comes from `getErrorMessage(error)` ([`frontend-error-handling.md`](../../../frontend-error-handling.md) §5.2).
- `onRetry?: () => void`: shows "Try again", usually `refetch`. Leave it out when a retry cannot help (`404`).
- A container: the block takes its full width.

## Anatomy

- `role="alert"`. A column, content aligned to the start, gap `space-3`, padding `space-4`, 1px `border`, `radius-md`.
- Message: `body` in `foreground`.
- Button (compact primary): `small`, padding `space-1.5` by `space-3`, `radius-md`, `action` fill, `on-action` label, `action-hover` on hover.

## Do and don't

- Do let the catch point write the log. The block writes no log entry.
- Don't show the error code, the stack or the message of a bug.
- Known issue: in dark, the hover fill keeps zinc-700 under a black label (2.0:1).

The preview is a static rendition of `flex flex-col items-start gap-3 rounded-md border border-zinc-300 p-4 dark:border-zinc-700` and the button `rounded-md bg-zinc-900 px-3 py-1.5 text-sm text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-black`.
