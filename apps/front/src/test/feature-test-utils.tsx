import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { Providers } from "@/app/providers";
import { ApiError } from "@/lib/api";
import { getQueryClient } from "@/lib/query-client";
import {
  createMockBackApp,
  type MockBackApp,
  type MockData,
} from "./mock-back-app";

// Helpers for the unit tests of the features (openspec changes 261222-0653 and 261223-1515).

/** Renders the component inside `Providers` with an empty query cache. */
export function renderFeature(element: ReactElement) {
  getQueryClient().clear();
  return render(<Providers>{element}</Providers>);
}

/**
 * Puts a new mock back app behind the global `fetch`. The next call replaces it.
 * `vi.unstubAllGlobals()` brings the real `fetch` back.
 */
export function startMockBackApp(data?: Partial<MockData>): MockBackApp {
  const app = createMockBackApp(data);
  vi.stubGlobal("fetch", async (input: string, init: RequestInit = {}) => {
    // As in the browser, a response comes after the next render.
    await new Promise((resolve) => setTimeout(resolve, 0));
    const { pathname, searchParams } = new URL(input);
    const { status, body } = app.handle({
      method: init.method ?? "GET",
      path: pathname,
      query: searchParams,
      body: init.body ? JSON.parse(String(init.body)) : undefined,
    });
    return new Response(status === 204 ? null : JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  });
  return app;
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
