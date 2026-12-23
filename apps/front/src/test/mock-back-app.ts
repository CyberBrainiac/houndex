import type { Account } from "@repo/shared";

// The back app of the tests of the front app: the answers come from data in memory
// (openspec change 261223-1514, DS9). The journey tests run it as an HTTP server
// (journey/mock-back-app.ts). Node runs this file with no build, so it has no `@/` import.

export interface MockRequest {
  method: string;
  /** With no query, for example `/me`. */
  path: string;
  query: URLSearchParams;
  body: unknown;
}

export interface MockResponse {
  status: number;
  /** The response body of the back app (`backend-error-handling.md` §4). */
  body: unknown;
}

export interface MockBackApp {
  handle(request: MockRequest): MockResponse;
}

const ACCOUNT: Account = {
  id: "demo-customer",
  name: "Demo customer",
  email: "customer@demo.example",
  roles: [],
  createdAt: "2026-12-22T08:00:00.000Z",
};

function success(data: unknown, status = 200): MockResponse {
  return { status, body: { success: true, data, statusCode: status } };
}

function failure(
  status: number,
  errorCode: string,
  message: string,
): MockResponse {
  return {
    status,
    body: {
      success: false,
      data: null,
      statusCode: status,
      message,
      metadata: { timestamp: new Date().toISOString(), path: "", errorCode },
    },
  };
}

/** One mock back app with its own data. */
export function createMockBackApp(): MockBackApp {
  return {
    handle({ method, path }) {
      if (method === "GET" && path === "/me") return success(ACCOUNT);
      return failure(
        404,
        "RESOURCE_NOT_FOUND",
        `Cannot ${method} ${path}`,
      );
    },
  };
}
