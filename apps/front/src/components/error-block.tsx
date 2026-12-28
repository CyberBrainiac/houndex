"use client";

import { getErrorMessage } from "@/lib/errors";
import { CtaButton } from "./cta-button";

// The message of an error in place of data that did not load
// (openspec change 261203-1043, EM2). Overview: docs/frontend-error-handling.md §6.

export interface ErrorBlockProps {
  error: unknown;
  /** Shows the button "Try again". Give none when a retry cannot help (`404`). */
  onRetry?: () => void;
}

/** No log entry: the catch point of the error wrote it already. */
export function ErrorBlock({ error, onRetry }: ErrorBlockProps) {
  return (
    <div
      role="alert"
      className="flex w-full flex-col items-start gap-3 rounded-card border border-border p-6"
    >
      <p>{getErrorMessage(error)}</p>
      {onRetry && (
        <CtaButton size="compact" onClick={() => onRetry()}>
          Try again
        </CtaButton>
      )}
    </div>
  );
}
