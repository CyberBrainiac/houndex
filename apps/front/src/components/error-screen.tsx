"use client";

import Link from "next/link";
import { useEffect } from "react";
import { reportClientError } from "@/lib/errors";
import { CtaButton } from "./cta-button";
import { DogPicture } from "./dog-picture";
import { HEADING, MUTED, SCREEN, TEXT_LINK } from "./styles";

// The screen of a page that cannot render (openspec change 261203-1042, EP3–EP5).
// Overview: docs/frontend-error-handling.md §5.3.

export interface ErrorScreenProps {
  /** The value that was thrown. It can be a value that is not an Error. */
  error: unknown;
  /** The `retry` of Next.js: loads the data again and renders again. */
  retry: () => void;
}

/** The ID of a Next server error. It connects the screen with the terminal line. */
function digestOf(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  const { digest } = error as { digest?: unknown };
  return typeof digest === "string" ? digest : undefined;
}

export function ErrorScreen({ error, retry }: ErrorScreenProps) {
  useEffect(() => {
    // The reported set stops a second entry when the effect runs again (EP5).
    reportClientError(error, "boundary");
  }, [error]);

  const digest = digestOf(error);

  // Never the message, the name or the stack: they are for the developer (EP4).
  return (
    <main className={SCREEN}>
      <DogPicture name="sad-dog-error" />
      <h1 className={HEADING}>Something went wrong.</h1>
      <div className="flex flex-wrap items-center justify-center gap-4">
        <CtaButton onClick={() => retry()}>Try again</CtaButton>
        <Link href="/" className={TEXT_LINK}>
          Go to the home page
        </Link>
      </div>
      {digest && <p className={MUTED}>{`Error ID: ${digest}`}</p>}
    </main>
  );
}
