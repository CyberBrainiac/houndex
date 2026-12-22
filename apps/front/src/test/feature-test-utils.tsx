import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { Providers } from "@/app/providers";
import { ApiError } from "@/lib/api";
import { getQueryClient } from "@/lib/query-client";

// Helpers for the unit tests of the features (openspec change 261222-0653).

/** Renders the component inside `Providers` with an empty query cache. */
export function renderFeature(element: ReactElement) {
  getQueryClient().clear();
  return render(<Providers>{element}</Providers>);
}

/** The error of a call with no response. */
export function networkError(): ApiError {
  return new ApiError({
    code: "NETWORK_ERROR",
    status: 0,
    message: "Cannot reach the server. Try again later.",
    timestamp: "2026-12-22T08:00:00.000Z",
    method: "GET",
    location: "/test",
  });
}

/** The text of `networkError()` on the screen. */
export const NETWORK_ERROR_TEXT = "Cannot reach the server. Try again later.";
