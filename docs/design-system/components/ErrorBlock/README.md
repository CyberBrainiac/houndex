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
- Button: the compact CtaButton with `paw-bean` and `press` ("Try again").

## Do and don't

- Do let the catch point write the log. The block writes no log entry.
- Don't show the error code, the stack or the message of a bug.

The preview shows the design template. In Tailwind: `flex flex-col items-start gap-3 rounded-md border border-zinc-500 p-4`, and the CTA of CtaButton. The code today differs: see "Differences from the code" in the system README.
