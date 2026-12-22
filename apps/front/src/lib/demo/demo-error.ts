import { ERROR_TABLE, type ErrorCode } from "@repo/shared";
import { ApiError } from "@/lib/api";

/** The `ApiError` that the back app would give (openspec change 261222-0653, SP3). */
export function demoError(code: ErrorCode, message: string): ApiError {
  return new ApiError({
    code,
    status: ERROR_TABLE[code].status,
    message,
    timestamp: new Date().toISOString(),
    method: "GET",
    location: "/demo",
  });
}
